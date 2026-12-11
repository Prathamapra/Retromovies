import {
  PagesContext,
  ResolvedYoutube,
  extractYoutubeId,
  jsonResponse,
  resolveYoutubeVideo,
  verifyYoutubeId,
} from './_shared';

interface GeminiRestResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    groundingMetadata?: {
      groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
    };
  }>;
  error?: { message?: string };
}

interface RawMovieItem {
  title?: string;
  year?: number;
  language?: string;
  director?: string;
  synopsis?: string;
  youtubeUrl?: string;
  forumNote?: string;
}

function extractJsonArray(text: string): RawMovieItem[] {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) return [];
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const body = (await context.request.json()) as Record<string, unknown>;
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    const language = typeof body.language === 'string' ? body.language.trim() : 'All';

    if (!query || query.length < 2) {
      return jsonResponse(
        { error: 'Please enter a movie title, director, or era to search.' },
        400
      );
    }

    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'Search service is missing GEMINI_API_KEY in Cloudflare Pages Environment Variables.',
        },
        503
      );
    }

    const languageConstraint =
      language && language !== 'All'
        ? `Prioritize ${language} language classic Indian movies.`
        : 'Focus on classic Indian cinema, especially Kannada and Hindi films.';

    const prompt = `Search the web, cinema forums, and YouTube for classic retro Indian movies matching: "${query}".
${languageConstraint}
Find movies that are freely available to watch in full on YouTube (e.g. official studio channels like Shemaroo, Ultra, Rajshri, Sri Ganesh Video, Anand Audio, Lahari, Goldmines, B4U).

Return ONLY a JSON array inside a \`\`\`json code fence with up to 6 matching movies. Each item must have:
- "title": string (official movie title)
- "year": number (release year)
- "language": string ("Kannada" | "Hindi" | etc.)
- "director": string
- "synopsis": string (concise 1-2 sentence summary)
- "youtubeUrl": string (direct https://www.youtube.com/watch?v=... link if known)
- "forumNote": string (brief note on channel or forum source)`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'aistudio-build',
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }],
        }),
      }
    );

    const data = (await geminiRes.json()) as GeminiRestResponse;
    if (!geminiRes.ok) {
      return jsonResponse(
        { error: data.error?.message || 'Gemini search request failed.' },
        geminiRes.status
      );
    }

    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('\n') ?? '';

    const rawItems = extractJsonArray(text).filter(
      (item) => item && typeof item.title === 'string'
    );

    const movies = await Promise.all(
      rawItems.slice(0, 6).map(async (item) => {
        const title = String(item.title).trim();
        const year = typeof item.year === 'number' && item.year > 1920 ? item.year : null;
        const lang = typeof item.language === 'string' ? item.language.trim() : 'Indian Cinema';
        const rawUrl = typeof item.youtubeUrl === 'string' ? item.youtubeUrl : '';

        let resolved: ResolvedYoutube | null = null;
        const existingId = extractYoutubeId(rawUrl);
        if (existingId) {
          resolved = await verifyYoutubeId(existingId, false);
        }
        if (!resolved) {
          resolved = await resolveYoutubeVideo(
            `${title} ${year ?? ''} ${lang} full movie`.trim()
          );
        }

        return {
          title,
          year,
          language: lang,
          director: typeof item.director === 'string' ? item.director.trim() : 'Classic Archive',
          synopsis:
            typeof item.synopsis === 'string'
              ? item.synopsis.trim()
              : 'Classic Indian feature film indexed from public film archives.',
          youtubeUrl:
            resolved?.youtubeUrl ||
            rawUrl ||
            `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} full movie`)}`,
          youtubeId: resolved?.youtubeId ?? null,
          thumbnailUrl: resolved?.thumbnailUrl ?? null,
          forumNote:
            typeof item.forumNote === 'string'
              ? item.forumNote.trim()
              : resolved?.oembedAuthor
                ? `Hosted on ${resolved.oembedAuthor}`
                : 'Indexed from classic Indian cinema forums.',
        };
      })
    );

    const rawChunks = data.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources = rawChunks
      .map((chunk) => chunk.web)
      .filter((web): web is { uri: string; title?: string } => Boolean(web?.uri))
      .slice(0, 8)
      .map((web) => ({
        uri: web.uri,
        title: web.title || web.uri,
      }));

    return jsonResponse({ query, movies, sources });
  } catch (err: unknown) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to search web archives right now.' },
      500
    );
  }
}
