import { PagesContext, jsonResponse, searchOmdbAndYoutube } from './_shared';

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const body = (await context.request.json()) as Record<string, unknown>;
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    const language = typeof body.language === 'string' ? body.language.trim() : 'All';

    if (!query || query.length < 2) {
      return jsonResponse(
        { error: 'Please enter a movie title or keyword to search.' },
        400
      );
    }

    const apiKey = context.env.OMDB_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'Search service is missing OMDB_API_KEY in Cloudflare Worker Variables and Secrets.',
        },
        503
      );
    }

    const { movies, sources } = await searchOmdbAndYoutube(query, language, apiKey);
    return jsonResponse({ query, movies, sources });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to search OMDb right now.';
    const status = message.includes('OMDB_INVALID_KEY') ? 401 : 500;
    return jsonResponse({ error: message }, status);
  }
}
