import { readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * CARDBOT's counted games (SPEC-cardbot.md, "The counted games"):
 *
 *   GET /api/cardbot/counts?format=standard | wild | twist  ->  the file `scripts/cardbot-counts.mjs` made this morning
 *
 * The whole file for a format, the same for everybody: which deck or cards a reader has never comes here (the page works it
 * out by itself). Only three names open a file. Counts of games; nobody is in it.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FORMATS = ['standard', 'wild', 'twist'];
const KEEP_MS = 10 * 60 * 1000;
const kept = new Map<string, { at: number; text: string | null }>();

async function read(format: string): Promise<string | null> {
  const had = kept.get(format);
  if (had && Date.now() - had.at < KEEP_MS) return had.text;
  const dir = process.env.CARDBOT_COUNTS_DIR || 'I:\\DEBASER\\cardbot-counts';
  // The comment keeps the build's file tracer from reading this as "every .json in the project" (Temp/check-build-trace.cjs).
  const text = await readFile(path.join(/* turbopackIgnore: true */ dir, `${format}.json`), 'utf8').catch(() => null);
  kept.set(format, { at: Date.now(), text });
  return text;
}

export async function GET(request: Request): Promise<Response> {
  const format = new URL(request.url).searchParams.get('format') ?? '';
  if (!FORMATS.includes(format)) return Response.json({ error: 'CARDBOT has counted games for standard, wild and twist.' }, { status: 400 });
  const text = await read(format);
  if (text === null) return Response.json({ error: 'NO COUNTED GAMES JUST NOW.' }, { status: 404, headers: { 'cache-control': 'no-store' } });
  return new Response(text, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=1800' } });
}
