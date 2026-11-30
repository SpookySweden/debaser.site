import { safeFetchText } from '../../../lib/web/safe-fetch';
import { readWidgetScript, WIDGET_SCRIPT_FALLBACK } from '../../../lib/watch/youtube-widget';

/**
 * Which file YouTube's player script is today (R1130-74, `app/lib/watch/youtube-widget.ts`):
 *
 *   GET /api/watch/youtube-widget  ->  { script: 'https://www.youtube.com/s/player/<version>/www-widgetapi.vflset/www-widgetapi.js' }
 *
 * For the room's player when YouTube's loader can't be loaded in the visitor's own browser. This server reads the loader
 * without any cookies, at most once an hour, and keeps the last good answer; with none yet, the one known on 2026-11-30.
 * Nobody's address or account goes to YouTube: it is the same request for everyone. Open to guests, as the room is.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const KEEP_MS = 60 * 60 * 1000;
let kept: { script: string; at: number } | null = null;
let asking: Promise<string> | null = null;

async function ask(): Promise<string> {
  try {
    const loader = await safeFetchText('https://www.youtube.com/iframe_api', { allowedHosts: ['www.youtube.com'], timeoutMs: 6000, maxBytes: 64 * 1024, accept: 'text/javascript' });
    const script = readWidgetScript(loader);
    if (script !== null) kept = { script, at: Date.now() };
  } catch {
    // Unreachable for now: the last good answer stands (and is asked again in a minute, not an hour).
    if (kept !== null) kept = { script: kept.script, at: Date.now() - KEEP_MS + 60_000 };
  }
  return kept?.script ?? WIDGET_SCRIPT_FALLBACK;
}

export async function GET(): Promise<Response> {
  let script = kept?.script ?? null;
  if (kept === null || Date.now() - kept.at > KEEP_MS) {
    asking ??= ask().finally(() => (asking = null));
    script = await asking;
  }
  return new Response(JSON.stringify({ script: script ?? WIDGET_SCRIPT_FALLBACK }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600' },
  });
}
