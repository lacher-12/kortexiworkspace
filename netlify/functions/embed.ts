import { cosineSimilarity, createGeminiClient, extractGeminiError } from './_shared';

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

    const { query, items } = (await req.json()) as {
      query?: string;
      items?: Array<{
        id: string;
        title: string;
        snippet: string;
        source: string;
        imageBase64?: string;
        mimeType?: string;
      }>;
    };

    if (!query || !Array.isArray(items) || items.length === 0) {
      return Response.json(
        { error: 'Query and at least one searchable item are required.' },
        { status: 400 }
      );
    }

    const trimmedItems = items.slice(0, 24);
    const contents: Array<string | { inlineData: { data: string; mimeType: string } }> = [
      query.slice(0, 1000),
      ...trimmedItems.map((item) =>
        item.imageBase64 && item.mimeType
          ? { inlineData: { data: item.imageBase64, mimeType: item.mimeType } }
          : `${item.title}\n${item.snippet}`.slice(0, 1500)
      ),
    ];

    const embedResult = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents,
    });

    const embeddings = embedResult.embeddings || [];
    const queryVec = embeddings[0]?.values || [];

    const ranked = trimmedItems
      .map((item, idx) => {
        const itemVec = embeddings[idx + 1]?.values || [];
        const score = cosineSimilarity(queryVec, itemVec);
        return {
          id: item.id,
          title: item.title,
          snippet: item.snippet,
          source: item.source,
          score: Number(score.toFixed(4)),
        };
      })
      .sort((a, b) => b.score - a.score);

    return Response.json({ results: ranked });
  } catch (error: unknown) {
    const parsedErr = extractGeminiError(error);
    return Response.json({ error: parsedErr.message }, { status: parsedErr.status });
  }
}
