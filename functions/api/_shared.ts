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
  OMDB_API_KEY?: string;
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

export interface OmdbDiscoveredMovie {
  title: string;
  year: number | null;
  language: string;
  director: string;
  synopsis: string;
  youtubeUrl: string;
  youtubeId: string | null;
  thumbnailUrl: string | null;
  forumNote: string;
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

interface OmdbSearchHit {
  Title: string;
  Year: string;
  imdbID: string;
  Poster: string;
}

interface OmdbSearchResponse {
  Search?: OmdbSearchHit[];
  Response: 'True' | 'False';
  Error?: string;
}

interface OmdbDetailResponse {
  Title?: string;
  Year?: string;
  Director?: string;
  Language?: string;
  Plot?: string;
  Poster?: string;
  imdbID?: string;
  Response: 'True' | 'False';
}

function cleanOmdbSearchQuery(raw: string): { titleQuery: string; yearHint: string | null } {
  const yearMatch = raw.match(/\b(19\d{2}|20\d{2})\b/);
  const yearHint = yearMatch ? yearMatch[1] : null;
  const cleaned = raw
    .replace(/\b(19\d{2}|20\d{2})\b/g, ' ')
    .replace(/\b(full\s*movie|movie|hindi|kannada|tamil|telugu|malayalam|marathi|watch|free|hd|youtube)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    titleQuery: cleaned.length >= 2 ? cleaned : raw.trim(),
    yearHint,
  };
}

export async function searchOmdbAndYoutube(
  rawQuery: string,
  language: string,
  apiKey: string
): Promise<{
  movies: OmdbDiscoveredMovie[];
  sources: Array<{ uri: string; title: string }>;
}> {
  const { titleQuery, yearHint } = cleanOmdbSearchQuery(rawQuery);

  const fetchOmdbSearch = async (q: string, yr: string | null): Promise<OmdbSearchResponse> => {
    const params = new URLSearchParams({
      apikey: apiKey,
      s: q,
      type: 'movie',
    });
    if (yr) params.set('y', yr);

    const res = await fetch(`https://www.omdbapi.com/?${params.toString()}`, {
      signal: AbortSignal.timeout(6000),
    });
    return (await res.json()) as OmdbSearchResponse;
  };

  let searchData = await fetchOmdbSearch(titleQuery, yearHint);
  if (searchData.Response === 'False' && yearHint) {
    searchData = await fetchOmdbSearch(titleQuery, null);
  }
  if (searchData.Response === 'False' && titleQuery.toLowerCase() === 'vastav') {
    searchData = await fetchOmdbSearch('Vaastav', yearHint);
  }

  if (searchData.Response === 'False') {
    if (searchData.Error?.toLowerCase().includes('invalid api key')) {
      throw new Error('OMDB_INVALID_KEY: Invalid OMDB_API_KEY configured.');
    }
    return { movies: [], sources: [] };
  }

  const hits = (searchData.Search ?? []).slice(0, 8);
  const details = await Promise.all(
    hits.map(async (hit) => {
      try {
        const res = await fetch(
          `https://www.omdbapi.com/?apikey=${encodeURIComponent(apiKey)}&i=${encodeURIComponent(hit.imdbID)}&plot=short`,
          { signal: AbortSignal.timeout(5000) }
        );
        const detail = (await res.json()) as OmdbDetailResponse;
        return detail.Response === 'True' ? detail : null;
      } catch {
        return null;
      }
    })
  );

  const validDetails = details.filter((d): d is OmdbDetailResponse => Boolean(d?.Title));
  const langLower = language.trim().toLowerCase();
  const filteredDetails =
    langLower && langLower !== 'all'
      ? validDetails.filter((d) => (d.Language || '').toLowerCase().includes(langLower))
      : validDetails;

  const selected = (filteredDetails.length > 0 ? filteredDetails : validDetails).slice(0, 6);

  const movies: OmdbDiscoveredMovie[] = await Promise.all(
    selected.map(async (d) => {
      const title = d.Title || 'Untitled';
      const parsedYear = d.Year ? Number.parseInt(d.Year, 10) : null;
      const year = parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null;
      const primaryLang =
        langLower && langLower !== 'all'
          ? language
          : d.Language && d.Language !== 'N/A'
            ? d.Language.split(',')[0].trim()
            : 'Indian Cinema';

      const resolved = await resolveYoutubeVideo(
        `${title} ${year ?? ''} ${primaryLang} full movie`.trim()
      );

      const posterFallback = d.Poster && d.Poster !== 'N/A' ? d.Poster : null;

      return {
        title,
        year,
        language: primaryLang,
        director: d.Director && d.Director !== 'N/A' ? d.Director : 'Classic Archive',
        synopsis:
          d.Plot && d.Plot !== 'N/A'
            ? d.Plot
            : `Classic ${primaryLang} feature film indexed via OMDb.`,
        youtubeUrl:
          resolved?.youtubeUrl ||
          `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} full movie`)}`,
        youtubeId: resolved?.youtubeId ?? null,
        thumbnailUrl: resolved?.thumbnailUrl || posterFallback,
        forumNote: resolved?.oembedAuthor
          ? `${resolved.oembedAuthor} · OMDb ${d.imdbID ?? ''}`.trim()
          : `Indexed via OMDb (${d.imdbID ?? 'IMDb'})`,
      };
    })
  );

  const sources = selected
    .filter((d) => Boolean(d.imdbID))
    .map((d) => ({
      uri: `https://www.imdb.com/title/${d.imdbID}/`,
      title: `${d.Title} (${d.Year}) — IMDb / OMDb`,
    }));

  return { movies, sources };
}
