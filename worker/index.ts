import { Env, jsonResponse } from '../functions/api/_shared';
import {
  onRequestDelete as moviesDelete,
  onRequestGet as moviesGet,
  onRequestPost as moviesPost,
} from '../functions/api/movies';
import { onRequestPost as resolveMoviePost } from '../functions/api/resolve-movie';
import { onRequestPost as searchMoviesPost } from '../functions/api/search-movies';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const context = { request, env };

    if (url.pathname === '/api/movies') {
      if (request.method === 'GET') return moviesGet(context);
      if (request.method === 'POST') return moviesPost(context);
      if (request.method === 'DELETE') return moviesDelete(context);
      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    if (url.pathname === '/api/resolve-movie' && request.method === 'POST') {
      return resolveMoviePost(context);
    }

    if (url.pathname === '/api/search-movies' && request.method === 'POST') {
      return searchMoviesPost(context);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not found', { status: 404 });
  },
};
