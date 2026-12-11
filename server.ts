import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  extractYoutubeId,
  resolveYoutubeVideo,
  searchOmdbAndYoutube,
} from './functions/api/_shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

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
      res.status(400).json({ error: 'Please enter a movie title or keyword to search.' });
      return;
    }

    const apiKey = process.env.OMDB_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Search service is missing OMDB_API_KEY. Please configure it in Settings > Secrets.',
      });
      return;
    }

    try {
      const { movies, sources } = await searchOmdbAndYoutube(query, language, apiKey);
      res.json({ query, movies, sources });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to search OMDb right now.';
      const status = message.includes('OMDB_INVALID_KEY') ? 401 : 500;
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
        error:
          'Could not find a direct YouTube video for that input. Try pasting the YouTube link directly.',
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
