import { PagesContext, jsonResponse, resolveMovieWithDescription } from './_shared';

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const body = (await context.request.json()) as Record<string, unknown>;
    const input = typeof body.input === 'string' ? body.input.trim() : '';
    const language = typeof body.language === 'string' ? body.language.trim() : '';
    const titleHint = typeof body.title === 'string' ? body.title.trim() : '';

    if (!input || input.length < 2) {
      return jsonResponse({ error: 'Enter a movie title or YouTube link.' }, 400);
    }

    const resolved = await resolveMovieWithDescription(
      input,
      language,
      context.env.OMDB_API_KEY,
      titleHint || undefined
    );
    if (!resolved) {
      return jsonResponse(
        {
          error:
            'Could not find a direct YouTube video for that input. Try pasting the YouTube link directly.',
        },
        404
      );
    }

    return jsonResponse(resolved);
  } catch (err: unknown) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to resolve YouTube video.' },
      500
    );
  }
}
