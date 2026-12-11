import { PagesContext, extractYoutubeId, jsonResponse } from './_shared';

interface MovieRow {
  id: string;
  title: string;
  year: number;
  language: string;
  director: string;
  youtube_id: string;
  youtube_url: string;
  thumbnail_url: string;
  synopsis: string;
  source_label: string;
  added_by_name: string;
  created_at: string;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  if (!context.env.DB) {
    return jsonResponse({ provider: 'firebase', movies: [] });
  }

  try {
    const { results } = await context.env.DB.prepare(
      'SELECT id, title, year, language, director, youtube_id, youtube_url, thumbnail_url, synopsis, source_label, added_by_name, created_at FROM movies ORDER BY created_at DESC LIMIT 50'
    ).all<MovieRow>();

    const movies = results.map((row) => ({
      id: row.id,
      title: row.title,
      year: row.year,
      language: row.language,
      director: row.director,
      youtubeId: row.youtube_id,
      youtubeUrl: row.youtube_url,
      thumbnailUrl: row.thumbnail_url,
      synopsis: row.synopsis,
      sourceLabel: row.source_label,
      addedByName: row.added_by_name,
      createdAt: row.created_at,
    }));

    return jsonResponse({ provider: 'd1', movies });
  } catch (err: unknown) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to load movies from D1.' },
      500
    );
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  if (!context.env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  try {
    const body = (await context.request.json()) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const yearNum = Number(body.year);
    const language =
      typeof body.language === 'string' && body.language.trim()
        ? body.language.trim().slice(0, 40)
        : 'Indian Cinema';
    const director =
      typeof body.director === 'string' && body.director.trim()
        ? body.director.trim().slice(0, 100)
        : 'Classic Archive';
    const rawYoutubeId =
      typeof body.youtubeId === 'string'
        ? extractYoutubeId(body.youtubeId)
        : typeof body.youtubeUrl === 'string'
          ? extractYoutubeId(body.youtubeUrl)
          : null;

    if (!title) {
      return jsonResponse({ error: 'Movie title is required.' }, 400);
    }
    if (!Number.isInteger(yearNum) || yearNum < 1930 || yearNum > 2030) {
      return jsonResponse({ error: 'Release year must be between 1930 and 2030.' }, 400);
    }
    if (!rawYoutubeId) {
      return jsonResponse({ error: 'A valid YouTube video ID or link is required.' }, 400);
    }

    const synopsis =
      typeof body.synopsis === 'string' && body.synopsis.trim()
        ? body.synopsis.trim().slice(0, 400)
        : `Classic ${language} feature film added to Retro Movies.`;
    const sourceLabel =
      typeof body.sourceLabel === 'string' && body.sourceLabel.trim()
        ? body.sourceLabel.trim().slice(0, 120)
        : 'Community Addition';
    const addedByName =
      typeof body.addedByName === 'string' && body.addedByName.trim()
        ? body.addedByName.trim().slice(0, 80)
        : 'Community Member';

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    const id = `${slug || 'movie'}-${yearNum}-${rawYoutubeId}`.slice(0, 120);
    const youtubeUrl = `https://www.youtube.com/watch?v=${rawYoutubeId}`;
    const thumbnailUrl = `https://i.ytimg.com/vi/${rawYoutubeId}/hqdefault.jpg`;

    await context.env.DB.prepare(
      `INSERT OR REPLACE INTO movies (id, title, year, language, director, youtube_id, youtube_url, thumbnail_url, synopsis, source_label, added_by_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        title,
        yearNum,
        language,
        director,
        rawYoutubeId,
        youtubeUrl,
        thumbnailUrl,
        synopsis,
        sourceLabel,
        addedByName
      )
      .run();

    return jsonResponse(
      {
        id,
        title,
        year: yearNum,
        language,
        director,
        youtubeId: rawYoutubeId,
        youtubeUrl,
        thumbnailUrl,
        synopsis,
        sourceLabel,
        addedByName,
      },
      201
    );
  } catch (err: unknown) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to save movie to D1.' },
      500
    );
  }
}

export async function onRequestDelete(context: PagesContext): Promise<Response> {
  if (!context.env.DB) {
    return jsonResponse({ error: 'D1 database binding "DB" is not configured.' }, 500);
  }

  const url = new URL(context.request.url);
  const id = url.searchParams.get('id')?.trim();
  if (!id || id.length > 128) {
    return jsonResponse({ error: 'Valid movie id is required.' }, 400);
  }

  try {
    await context.env.DB.prepare('DELETE FROM movies WHERE id = ?').bind(id).run();
    return jsonResponse({ deleted: true, id });
  } catch (err: unknown) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to delete movie from D1.' },
      500
    );
  }
}
