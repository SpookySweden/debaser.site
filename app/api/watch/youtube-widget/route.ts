import { safeFetchText } from '../../../lib/web/safe-fetch';
import { widgetAsker } from '../../../lib/watch/youtube-widget';

/**
 * Which file YouTube's player script is today (R1130-74, `app/lib/watch/youtube-widget.ts`):
 *
 *   GET /api/watch/youtube-widget  ->  { script: 'https://www.youtube.com/s/player/<version>/www-widgetapi.vflset/www-widgetapi.js' }
 *
 * For the room's player when YouTube's loader can't be loaded in the visitor's own browser. This server reads the loader
 * without any cookies, at most once an hour (once a minute after a failure), and keeps the last good answer; with none yet, the
 * one known on 2026-11-30. Nobody's address or account goes to YouTube: it is the same request for everyone. Open to guests, as
 * the room is.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const widgetScript = widgetAsker(() =>
  safeFetchText('https://www.youtube.com/iframe_api', { allowedHosts: ['www.youtube.com'], timeoutMs: 6000, maxBytes: 64 * 1024, accept: 'text/javascript' }),
);

export async function GET(): Promise<Response> {
  return new Response(JSON.stringify({ script: await widgetScript() }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600' },
  });
}
