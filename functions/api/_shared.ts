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
  videoDescription?: string;
}

export interface ResolvedMovieMetadata {
  youtubeId: string;
  youtubeUrl: string;
  thumbnailUrl: string;
  suggestedTitle: string;
  suggestedYear: number | null;
  suggestedLanguage: string | null;
  director: string;
  synopsis: string;
  channelName: string;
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

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\\u0026/g, '&')
    .replace(/\\"/g, '"')
    .replace(/\\n/g, ' ');
}

async function fetchWatchPageMetadata(
  id: string
): Promise<{ title?: string; author?: string; description?: string }> {
  try {
    const html = await fetch(`https://www.youtube.com/watch?v=${id}`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(5000),
    }).then((r) => r.text());

    const ogTitle =
      html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/<title>([^<]+)<\/title>/i)?.[1]?.replace(/\s*-\s*YouTube\s*$/i, '');

    const channelMatch =
      html.match(/"ownerChannelName":"([^"]+)"/)?.[1] ||
      html.match(/<link\s+itemprop="name"\s+content="([^"]+)"/i)?.[1];

    const shortDescMatch =
      html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1] ||
      html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1];

    return {
      title: ogTitle ? decodeHtmlEntities(ogTitle).trim() : undefined,
      author: channelMatch ? decodeHtmlEntities(channelMatch).trim() : undefined,
      description: shortDescMatch ? decodeHtmlEntities(shortDescMatch).trim() : undefined,
    };
  } catch {
    return {};
  }
}

async function fetchMetadataFallback(
  id: string
): Promise<{ title?: string; author?: string; description?: string }> {
  let title: string | undefined;
  let author: string | undefined;

  try {
    const watchUrl = `https://www.youtube.com/watch?v=${id}`;
    const oe = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (oe.ok) {
      const meta = (await oe.json()) as { title?: string; author_name?: string };
      title = meta.title;
      author = meta.author_name;
    }
  } catch {
    // Ignore oEmbed failure when embedding is disabled
  }

  if (!title) {
    try {
      const watchUrl = `https://www.youtube.com/watch?v=${id}`;
      const ne = await fetch(
        `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (ne.ok) {
        const meta = (await ne.json()) as { title?: string; author_name?: string; error?: string };
        if (!meta.error) {
          title = meta.title;
          author = meta.author_name;
        }
      }
    } catch {
      // Ignore noembed failure
    }
  }

  const pageMeta = !title ? await fetchWatchPageMetadata(id) : {};
  return {
    title: title || pageMeta.title,
    author: author || pageMeta.author,
    description: pageMeta.description,
  };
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
      videoDescription: meta.description,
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

function extractCleanTitleAndYear(rawTitle: string): { cleanTitle: string; yearHint: number | null } {
  const yearMatch = rawTitle.match(/\b(19\d{2}|20\d{2})\b/);
  const yearHint = yearMatch ? Number.parseInt(yearMatch[1], 10) : null;

  const firstSegment = rawTitle.split(/[|•–—]/)[0] || rawTitle;
  const cleaned = firstSegment
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/\b(19\d{2}|20\d{2})\b/g, ' ')
    .replace(
      /\b(full\s*hd|full\s*movie|hd\s*movie|kannada\s*movie|hindi\s*movie|tamil\s*movie|telugu\s*movie|malayalam\s*movie|movie|4k|1080p|720p|with\s*subtitles|eng\s*sub|official|superhit|blockbuster|classic|part\s*\d+)\b/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();

  return {
    cleanTitle: cleaned.length >= 2 ? cleaned : firstSegment.trim(),
    yearHint,
  };
}

function trimToConciseSummary(text: string, maxLength = 320): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;

  const slice = normalized.slice(0, maxLength);
  const lastPeriod = slice.lastIndexOf('. ');
  if (lastPeriod > maxLength * 0.45) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  return `${slice.replace(/\s+\S*$/, '').trim()}...`;
}

async function fetchWikipediaMovieSummary(
  title: string,
  yearHint: number | null,
  languageHint: string
): Promise<{ title?: string; synopsis?: string } | null> {
  try {
    const searchQuery = [title, yearHint || '', languageHint || '', 'film']
      .filter(Boolean)
      .join(' ');

    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        searchQuery
      )}&srlimit=3&format=json`,
      {
        headers: { 'User-Agent': 'RetroMoviesApp/1.0' },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!searchRes.ok) return null;

    const searchJson = (await searchRes.json()) as {
      query?: { search?: Array<{ title: string; snippet?: string }> };
    };
    const candidates = searchJson.query?.search || [];
    if (candidates.length === 0) return null;

    const preferred =
      candidates.find((c) => /film|movie/i.test(c.title) || /film|directed|starring/i.test(c.snippet || '')) ||
      candidates[0];

    const summaryRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        preferred.title.replace(/ /g, '_')
      )}`,
      {
        headers: { 'User-Agent': 'RetroMoviesApp/1.0' },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!summaryRes.ok) return null;

    const summary = (await summaryRes.json()) as { title?: string; extract?: string; type?: string };
    if (!summary.extract || summary.type === 'disambiguation') return null;
    if (!/film|movie|cinema|directed|starring|release/i.test(summary.extract)) return null;

    return {
      title: summary.title?.replace(/\s*\([^)]*film[^)]*\)\s*$/i, '').trim(),
      synopsis: trimToConciseSummary(summary.extract, 320),
    };
  } catch {
    return null;
  }
}

function cleanYoutubeDescription(rawDesc?: string): string | null {
  if (!rawDesc) return null;
  const cleaned = rawDesc
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/#\S+/g, '')
    .replace(/(?:subscribe|like|share|comment|follow us|click here|watch more)[^.!?\n]*[.!?\n]?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 30) return null;
  return trimToConciseSummary(cleaned, 300);
}

export async function resolveMovieWithDescription(
  input: string,
  languageHint: string,
  omdbApiKey?: string,
  titleHint?: string
): Promise<ResolvedMovieMetadata | null> {
  const isDirectLink = Boolean(extractYoutubeId(input));
  const searchInput = isDirectLink
    ? input
    : `${input} ${languageHint} full movie`.trim();

  const resolved = await resolveYoutubeVideo(searchInput);
  if (!resolved) return null;

  const trimmedHint = titleHint?.trim() || '';
  const rawTitleCandidate = trimmedHint
    ? trimmedHint
    : isDirectLink
      ? resolved.oembedTitle || input
      : input.length >= 2 && !extractYoutubeId(input)
        ? input
        : resolved.oembedTitle || input;

  const { cleanTitle, yearHint } = extractCleanTitleAndYear(rawTitleCandidate);
  const youtubeTitleInfo = resolved.oembedTitle
    ? extractCleanTitleAndYear(resolved.oembedTitle)
    : { cleanTitle: '', yearHint: null };

  const lookupTitle =
    cleanTitle && !extractYoutubeId(cleanTitle)
      ? cleanTitle
      : youtubeTitleInfo.cleanTitle || input;
  const effectiveYearHint = yearHint || youtubeTitleInfo.yearHint;

  let omdbDetail: OmdbDetailResponse | null = null;
  if (omdbApiKey && lookupTitle && !extractYoutubeId(lookupTitle)) {
    const fetchByTitle = async (t: string, y: number | null): Promise<OmdbDetailResponse | null> => {
      try {
        const params = new URLSearchParams({
          apikey: omdbApiKey,
          t,
          type: 'movie',
          plot: 'short',
        });
        if (y) params.set('y', String(y));
        const res = await fetch(`https://www.omdbapi.com/?${params.toString()}`, {
          signal: AbortSignal.timeout(4500),
        });
        const json = (await res.json()) as OmdbDetailResponse;
        return json.Response === 'True' ? json : null;
      } catch {
        return null;
      }
    };

    omdbDetail = await fetchByTitle(lookupTitle, effectiveYearHint);
    if (!omdbDetail && effectiveYearHint) {
      omdbDetail = await fetchByTitle(lookupTitle, null);
    }
    if (!omdbDetail) {
      // Fallback to OMDb search endpoint if exact title didn't match
      try {
        const searchParams = new URLSearchParams({
          apikey: omdbApiKey,
          s: lookupTitle,
          type: 'movie',
        });
        const sRes = await fetch(`https://www.omdbapi.com/?${searchParams.toString()}`, {
          signal: AbortSignal.timeout(4500),
        });
        const sJson = (await sRes.json()) as OmdbSearchResponse;
        const firstHit = sJson.Search?.[0];
        if (firstHit?.imdbID) {
          const dRes = await fetch(
            `https://www.omdbapi.com/?apikey=${encodeURIComponent(omdbApiKey)}&i=${encodeURIComponent(
              firstHit.imdbID
            )}&plot=short`,
            { signal: AbortSignal.timeout(4500) }
          );
          const dJson = (await dRes.json()) as OmdbDetailResponse;
          if (dJson.Response === 'True') omdbDetail = dJson;
        }
      } catch {
        // Ignore fallback failure
      }
    }
  }

  const omdbPlot =
    omdbDetail?.Plot && omdbDetail.Plot !== 'N/A' ? trimToConciseSummary(omdbDetail.Plot, 350) : null;

  const wikiResult =
    !omdbPlot && lookupTitle && !extractYoutubeId(lookupTitle)
      ? await fetchWikipediaMovieSummary(lookupTitle, effectiveYearHint, languageHint)
      : null;

  const finalTitle =
    omdbDetail?.Title ||
    wikiResult?.title ||
    (youtubeTitleInfo.cleanTitle && !extractYoutubeId(youtubeTitleInfo.cleanTitle)
      ? youtubeTitleInfo.cleanTitle
      : lookupTitle);

  const parsedOmdbYear = omdbDetail?.Year ? Number.parseInt(omdbDetail.Year, 10) : null;
  const finalYear =
    (parsedOmdbYear && !Number.isNaN(parsedOmdbYear) ? parsedOmdbYear : null) ||
    effectiveYearHint ||
    null;

  const rawLang =
    omdbDetail?.Language && omdbDetail.Language !== 'N/A'
      ? omdbDetail.Language.split(',')[0].trim()
      : null;

  const detectedLang =
    rawLang ||
    (/(kannada)/i.test(resolved.oembedTitle || '')
      ? 'Kannada'
      : /(hindi|bollywood)/i.test(resolved.oembedTitle || '')
        ? 'Hindi'
        : languageHint || null);

  const finalDirector =
    omdbDetail?.Director && omdbDetail.Director !== 'N/A'
      ? omdbDetail.Director
      : resolved.oembedAuthor || 'Classic Archive';

  const ytDesc = cleanYoutubeDescription(resolved.videoDescription);
  const autoSynopsis =
    omdbPlot ||
    wikiResult?.synopsis ||
    ytDesc ||
    `${finalTitle}${finalYear ? ` (${finalYear})` : ''} is a classic ${
      detectedLang || 'Indian'
    } feature film${
      finalDirector !== 'Classic Archive' ? ` directed by ${finalDirector}` : ''
    }, available to stream free on YouTube.`;

  return {
    youtubeId: resolved.youtubeId,
    youtubeUrl: resolved.youtubeUrl,
    thumbnailUrl: resolved.thumbnailUrl,
    suggestedTitle: finalTitle || resolved.oembedTitle || input,
    suggestedYear: finalYear,
    suggestedLanguage: detectedLang,
    director: finalDirector,
    synopsis: autoSynopsis,
    channelName: resolved.oembedAuthor || 'YouTube Archive',
  };
}
