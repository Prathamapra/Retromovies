import { PagesContext, extractYoutubeId, jsonResponse, resolveYoutubeVideo } from './_shared';

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const body = (await context.request.json()) as Record<string, unknown>;
    const input = typeof body.input === 'string' ? body.input.trim() : '';
    const language = typeof body.language === 'string' ? body.language.trim() : '';

    if (!input || input.length < 2) {
      return jsonResponse({ error: 'Enter a movie title or YouTube link.' }, 400);
    }

    const searchInput = extractYoutubeId(input)
      ? input
      : `${input} ${language} full movie`.trim();

    const resolved = await resolveYoutubeVideo(searchInput);
    if (!resolved) {
      return jsonResponse(
        {
          error:
            'Could not find a direct YouTube video for that input. Try pasting the YouTube link directly.',
        },
        404
      );
    }

    return jsonResponse({
      youtubeId: resolved.youtubeId,
      youtubeUrl: resolved.youtubeUrl,
      thumbnailUrl: resolved.thumbnailUrl,
      suggestedTitle: resolved.oembedTitle || input,
      channelName: resolved.oembedAuthor || 'YouTube Archive',
    });
  } catch (err: unknown) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to resolve YouTube video.' },
      500
    );
  }
}
