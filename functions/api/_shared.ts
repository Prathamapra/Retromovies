export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  DB?: D1Database;
  ASSETS?: {
    fetch(request: Request): Promise<Response>;
  };
  GEMINI_API_KEY?: string;
}

export interface PagesContext<E = Env> {
  request: Request;
  env: E;
}

export interface ResolvedYoutube {
  youtubeId: string;
  youtubeUrl: string;
  thumbnailUrl: string;
  oembedTitle?: string;
  oembedAuthor?: string;
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{11})/,
    /[?&]v=([A-Za-z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

async function fetchMetadataFallback(id: string): Promise<{ title?: string; author?: string }> {
  try {
    const watchUrl = `https://www.youtube.com/watch?v=${id}`;
    const oe = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (oe.ok) {
      const meta = (await oe.json()) as { title?: string; author_name?: string };
      return { title: meta.title, author: meta.author_name };
    }
  } catch {
    // Ignore oEmbed failure when embedding is disabled
  }

  try {
    const watchUrl = `https://www.youtube.com/watch?v=${id}`;
    const ne = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (ne.ok) {
      const meta = (await ne.json()) as { title?: string; author_name?: string; error?: string };
      if (!meta.error) {
        return { title: meta.title, author: meta.author_name };
      }
    }
  } catch {
    // Ignore noembed failure
  }

  return {};
}

export async function verifyYoutubeId(
  id: string,
  trustDirectId = false
): Promise<ResolvedYoutube | null> {
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  const thumbnailUrl = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  const meta = await fetchMetadataFallback(id);
  if (meta.title || trustDirectId) {
    return {
      youtubeId: id,
      youtubeUrl: watchUrl,
      thumbnailUrl,
      oembedTitle: meta.title,
      oembedAuthor: meta.author,
    };
  }

  try {
    const thumbRes = await fetch(thumbnailUrl, {
      method: 'HEAD',
      signal: AbortSignal.timeout(3500),
    });
    if (thumbRes.ok) {
      return {
        youtubeId: id,
        youtubeUrl: watchUrl,
        thumbnailUrl,
      };
    }
  } catch {
    // Fall through
  }

  return null;
}

export async function resolveYoutubeVideo(queryOrUrl: string): Promise<ResolvedYoutube | null> {
  const directId = extractYoutubeId(queryOrUrl);
  if (directId) {
    return await verifyYoutubeId(directId, true);
  }

  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(queryOrUrl)}`;
    const html = await fetch(searchUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(6000),
    }).then((r) => r.text());

    const ids = [
      ...new Set([...html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)].map((m) => m[1])),
    ];
    for (const candidateId of ids.slice(0, 5)) {
      const verified = await verifyYoutubeId(candidateId, false);
      if (verified) return verified;
    }
  } catch {
    // Fall through
  }

  return null;
}
