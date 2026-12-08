import net from 'net';
import { GoogleGenAI } from '@google/genai';

export interface SearchVisualResult {
  title: string;
  uri: string;
  domain: string;
  imageUrl: string | null;
  description: string | null;
}

export interface MapsPlaceCitation {
  title: string;
  uri: string;
  placeId?: string;
  reviewSnippets: string[];
}

export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipVersion = net.isIP(lower);
  if (ipVersion === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
  }
  if (ipVersion === 6) {
    if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

export function sanitizePublicHttpsUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

export async function fetchSearchVisualCard(
  title: string,
  rawUri: string
): Promise<SearchVisualResult> {
  const safeUri = sanitizePublicHttpsUrl(rawUri);
  let domain = 'web';
  try {
    domain = new URL(rawUri).hostname.replace(/^www\./, '');
  } catch {
    domain = 'web';
  }

  if (!safeUri) {
    return {
      title: title || domain,
      uri: rawUri,
      domain,
      imageUrl: null,
      description: null,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1100);
  try {
    const resp = await fetch(safeUri, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'KortexWorkspacePreview/1.0',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    const finalSafe = sanitizePublicHttpsUrl(resp.url);
    if (!resp.ok || !finalSafe) {
      return { title: title || domain, uri: safeUri, domain, imageUrl: null, description: null };
    }
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
      return { title: title || domain, uri: safeUri, domain, imageUrl: null, description: null };
    }

    const html = (await resp.text()).slice(0, 65000);
    const ogImageMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
    const ogDescMatch =
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);

    let imageUrl: string | null = null;
    if (ogImageMatch?.[1]) {
      try {
        const resolvedImg = new URL(decodeHtmlEntities(ogImageMatch[1]), finalSafe).toString();
        imageUrl = sanitizePublicHttpsUrl(resolvedImg);
      } catch {
        imageUrl = null;
      }
    }

    return {
      title: title || domain,
      uri: safeUri,
      domain,
      imageUrl,
      description: ogDescMatch?.[1] ? decodeHtmlEntities(ogDescMatch[1]).slice(0, 140) : null,
    };
  } catch {
    return { title: title || domain, uri: safeUri, domain, imageUrl: null, description: null };
  } finally {
    clearTimeout(timeout);
  }
}

export function shouldAutoRouteToMaps(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  return /\b(near me|nearby|restaurants?|cafes?|hotels?|directions?|route|map|places?|parks?|hospitals?|airports?|pharmacy|coffee shops?|where is|how far)\b/.test(
    lower
  );
}

export function shouldAutoRouteToSearch(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  return /\b(latest|today|news|current|price|weather|score|2025|2026|who won|release date|stock|live)\b/.test(
    lower
  );
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function extractGeminiError(error: unknown): {
  status: number;
  message: string;
  requiresPaidKey: boolean;
} {
  const errObj = error as { status?: number; message?: string };
  let status = typeof errObj?.status === 'number' ? errObj.status : 500;
  let rawMessage = errObj?.message || 'Unable to generate response.';

  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: { code?: number; message?: string; status?: string };
    };
    if (parsed?.error) {
      if (typeof parsed.error.code === 'number') status = parsed.error.code;
      if (parsed.error.message) rawMessage = parsed.error.message;
    }
  } catch {
    // rawMessage is plain text
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Gemini API quota or rate limit exceeded. Wait a few seconds and retry, or configure a billing-enabled GEMINI_API_KEY in Netlify environment variables.',
      requiresPaidKey: true,
    };
  }

  if (status === 403 || /PERMISSION_DENIED|paid|billing/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        'This model requires a billing-enabled GEMINI_API_KEY in your environment variables.',
      requiresPaidKey: true,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
    requiresPaidKey: false,
  };
}

export function isQuotaOrRateLimitError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string };
  const status = errObj?.status;
  const msg = errObj?.message || '';
  return (
    status === 429 ||
    status === 503 ||
    status === 403 ||
    /RESOURCE_EXHAUSTED|PERMISSION_DENIED|quota|rate limit|unavailable/i.test(msg)
  );
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
