import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface ResolvedYoutube {
  youtubeId: string;
  youtubeUrl: string;
  thumbnailUrl: string;
  oembedTitle?: string;
  oembedAuthor?: string;
}

interface DiscoveredMovie {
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

function extractYoutubeId(url: string): string | null {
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
    // Ignore oEmbed failure (e.g. 401 when uploader disables embeds)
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

async function verifyYoutubeId(id: string, trustDirectId = false): Promise<ResolvedYoutube | null> {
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

  // Verify thumbnail exists if oEmbed failed (e.g. embed-disabled full movie)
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

async function resolveYoutubeVideo(queryOrUrl: string): Promise<ResolvedYoutube | null> {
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

    const ids = [...new Set([...html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)].map((m) => m[1]))];
    for (const candidateId of ids.slice(0, 5)) {
      const verified = await verifyYoutubeId(candidateId, false);
      if (verified) return verified;
    }
  } catch {
    // Fall through cleanly
  }
  return null;
}

function extractJsonArray(text: string): Array<Partial<DiscoveredMovie>> {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    return [];
  }
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/movies', (_req, res) => {
    res.json({ provider: 'firebase', movies: [] });
  });

  app.post('/api/search-movies', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const language = typeof req.body?.language === 'string' ? req.body.language.trim() : 'All';

    if (!query || query.length < 2) {
      res.status(400).json({ error: 'Please enter a movie title, director, or era to search.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Search service is missing GEMINI_API_KEY. Please configure it in Settings > Secrets.',
      });
      return;
    }

    try {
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

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const rawItems = extractJsonArray(response.text ?? '').filter(
        (item) => item && typeof item.title === 'string'
      );

      // Resolve real verified direct YouTube watch links & thumbnails in parallel
      const movies: DiscoveredMovie[] = await Promise.all(
        rawItems.slice(0, 6).map(async (item) => {
          const title = String(item.title).trim();
          const year = typeof item.year === 'number' && item.year > 1920 ? item.year : null;
          const lang = typeof item.language === 'string' ? item.language.trim() : 'Indian Cinema';
          const rawUrl = typeof item.youtubeUrl === 'string' ? item.youtubeUrl : '';

          let resolved: ResolvedYoutube | null = null;
          const existingId = extractYoutubeId(rawUrl);
          if (existingId) {
            resolved = await verifyYoutubeId(existingId);
          }
          if (!resolved) {
            resolved = await resolveYoutubeVideo(`${title} ${year ?? ''} ${lang} full movie`.trim());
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

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = rawChunks
        .map((chunk) => chunk.web)
        .filter((web): web is { uri: string; title?: string } => Boolean(web?.uri))
        .slice(0, 8)
        .map((web) => ({
          uri: web.uri,
          title: web.title || web.uri,
        }));

      res.json({
        query,
        movies,
        sources,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to search web archives right now.';
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/resolve-movie', async (req, res) => {
    const input = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    const language = typeof req.body?.language === 'string' ? req.body.language.trim() : '';

    if (!input || input.length < 2) {
      res.status(400).json({ error: 'Enter a movie title or YouTube link.' });
      return;
    }

    const searchInput = extractYoutubeId(input)
      ? input
      : `${input} ${language} full movie`.trim();

    const resolved = await resolveYoutubeVideo(searchInput);
    if (!resolved) {
      res.status(404).json({
        error: 'Could not find a direct YouTube video for that input. Try pasting the YouTube link directly.',
      });
      return;
    }

    res.json({
      youtubeId: resolved.youtubeId,
      youtubeUrl: resolved.youtubeUrl,
      thumbnailUrl: resolved.thumbnailUrl,
      suggestedTitle: resolved.oembedTitle || input,
      channelName: resolved.oembedAuthor || 'YouTube Archive',
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Retro Movies server listening on http://localhost:${PORT}`);
  });
}

startServer();
