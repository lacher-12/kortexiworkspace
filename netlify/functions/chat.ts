import { ThinkingLevel } from '@google/genai';
import {
  createGeminiClient,
  extractGeminiError,
  fetchSearchVisualCard,
  isQuotaOrRateLimitError,
  MapsPlaceCitation,
  sanitizePublicHttpsUrl,
  shouldAutoRouteToMaps,
  shouldAutoRouteToSearch,
  sleep,
} from './_shared';

let paidCarbonUnavailable = false;

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 });
  }

  try {
    const ai = createGeminiClient();
    if (!ai) {
      return Response.json(
        { error: 'GEMINI_API_KEY is not configured in Netlify environment variables.' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as {
      prompt?: string;
      mode?: 'chat' | 'study' | 'search' | 'maps' | 'thinking';
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      workspaceContext?: string;
      attachments?: Array<{ name: string; mimeType: string; dataBase64?: string; textContent?: string }>;
      userLocation?: { latitude: number; longitude: number } | null;
      fallbackToHydrogen?: boolean;
    };

    const {
      prompt,
      mode = 'chat',
      history = [],
      workspaceContext = '',
      attachments = [],
      userLocation,
      fallbackToHydrogen = false,
    } = body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return Response.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    let effectiveMode = mode;
    if (mode === 'chat') {
      if (shouldAutoRouteToMaps(prompt)) {
        effectiveMode = 'maps';
      } else if (shouldAutoRouteToSearch(prompt)) {
        effectiveMode = 'search';
      }
    }

    const systemInstructions: Record<string, string> = {
      chat: 'You are Kortex Workspace, a fast, accurate AI assistant integrated with Google Workspace, Google Search, and Google Maps. Respond concisely with clear Markdown and tables when helpful.',
      study:
        'You are Kortex Study Tutor. Teach clearly with structured summaries, examples, and whenever helpful include a section titled "## Study Flashcards" with Q: and A: pairs separated cleanly so learners can review interactively.',
      search:
        'You are Kortex Web Search Assistant. Use live Google Search results to provide accurate, up-to-date answers with clear Markdown headings and concise bullet summaries.',
      maps: 'You are Kortex Maps & Places Assistant. Provide helpful, grounded location recommendations and actionable place details based strictly on Google Maps results.',
      thinking:
        'You are Kortex Deep Reasoning Analyst. Break down complex problems methodically, evaluate edge cases, and present rigorous, well-structured conclusions.',
    };

    const contextParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

    if (workspaceContext && typeof workspaceContext === 'string' && workspaceContext.trim()) {
      contextParts.push({
        text: `Attached Google Workspace Context:\n${workspaceContext.slice(0, 14000)}`,
      });
    }

    if (Array.isArray(attachments)) {
      for (const att of attachments.slice(0, 4)) {
        if (att.textContent) {
          contextParts.push({
            text: `Attached file "${att.name}":\n${att.textContent.slice(0, 10000)}`,
          });
        } else if (att.dataBase64 && att.mimeType) {
          contextParts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.dataBase64,
            },
          });
        }
      }
    }

    const conversationContents = [
      ...history.slice(-6).map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(msg.content).slice(0, 3500) }],
      })),
      {
        role: 'user',
        parts: [...contextParts, { text: prompt.trim() }],
      },
    ];

    let modelName = 'gemini-4-hydrogen';
    const config: Record<string, unknown> = {
      systemInstruction: systemInstructions[effectiveMode] || systemInstructions.chat,
    };

    if (effectiveMode === 'thinking') {
      modelName =
        fallbackToHydrogen || paidCarbonUnavailable ? 'gemini-4-hydrogen' : 'gemini-4-carbon';
      config.thinkingConfig = {
        thinkingLevel: ThinkingLevel.HIGH,
      };
    } else {
      config.thinkingConfig = {
        thinkingLevel: ThinkingLevel.LOW,
      };
    }

    if (effectiveMode === 'search') {
      config.tools = [{ googleSearch: {} }];
    } else if (effectiveMode === 'maps') {
      config.tools = [{ googleMaps: {} }];
      if (
        userLocation &&
        typeof userLocation.latitude === 'number' &&
        typeof userLocation.longitude === 'number'
      ) {
        config.toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
            },
          },
        };
      }
    }

    const runGenerate = (targetModel: string, targetConfig: Record<string, unknown>) =>
      ai.models.generateContent({
        model: targetModel,
        contents: conversationContents,
        config: targetConfig,
      });

    let response;
    let finalModel = modelName;

    try {
      response = await runGenerate(modelName, config);
    } catch (firstErr: unknown) {
      if (!isQuotaOrRateLimitError(firstErr)) throw firstErr;

      if (modelName === 'gemini-4-carbon') {
        paidCarbonUnavailable = true;
        finalModel = 'gemini-4-hydrogen';
        try {
          response = await runGenerate(finalModel, config);
        } catch (hydrogenErr: unknown) {
          if (!isQuotaOrRateLimitError(hydrogenErr)) throw hydrogenErr;
          finalModel = 'gemini-3.1-flash-lite';
          response = await runGenerate(finalModel, { systemInstruction: config.systemInstruction });
        }
      } else {
        await sleep(450);
        try {
          response = await runGenerate(modelName, config);
        } catch (retryErr: unknown) {
          if (
            isQuotaOrRateLimitError(retryErr) &&
            (effectiveMode === 'chat' || effectiveMode === 'study')
          ) {
            finalModel = 'gemini-3.1-flash-lite';
            response = await runGenerate(finalModel, { systemInstruction: config.systemInstruction });
          } else {
            throw retryErr;
          }
        }
      }
    }

    const rawChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks || []) as Array<{
      web?: { title?: string; uri?: string };
      maps?: {
        title?: string;
        uri?: string;
        placeId?: string;
        placeAnswerSources?: { reviewSnippets?: Array<{ content?: string }> };
      };
    }>;

    const webSources: Array<{ title: string; uri: string }> = [];
    const mapsPlaces: MapsPlaceCitation[] = [];

    for (const chunk of rawChunks) {
      if (chunk.web?.uri) {
        const safeUri = sanitizePublicHttpsUrl(chunk.web.uri);
        if (safeUri) {
          webSources.push({
            title: chunk.web.title || safeUri,
            uri: safeUri,
          });
        }
      }
      if (chunk.maps?.uri) {
        const safeMapUri = sanitizePublicHttpsUrl(chunk.maps.uri);
        if (safeMapUri) {
          const reviewSnippets = (chunk.maps.placeAnswerSources?.reviewSnippets || [])
            .map((r) => r.content)
            .filter((v): v is string => Boolean(v))
            .slice(0, 2);
          mapsPlaces.push({
            title: chunk.maps.title || 'View on Google Maps',
            uri: safeMapUri,
            placeId: chunk.maps.placeId,
            reviewSnippets,
          });
        }
      }
    }

    const uniqueWebSources = Array.from(
      new Map(webSources.map((item) => [item.uri, item])).values()
    ).slice(0, 6);

    const visualResults =
      effectiveMode === 'search' && uniqueWebSources.length > 0
        ? await Promise.all(
            uniqueWebSources.slice(0, 4).map((src) => fetchSearchVisualCard(src.title, src.uri))
          )
        : undefined;

    return Response.json({
      text: response.text || 'No response returned.',
      modeUsed: effectiveMode,
      modelUsed: finalModel,
      webSources: uniqueWebSources,
      visualResults,
      mapsPlaces,
    });
  } catch (error: unknown) {
    const parsedErr = extractGeminiError(error);
    return Response.json(
      {
        error: parsedErr.message,
        requiresPaidKey: parsedErr.requiresPaidKey,
      },
      { status: parsedErr.status }
    );
  }
}
