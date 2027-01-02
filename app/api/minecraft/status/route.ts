import { pingMinecraft } from '../../../lib/minecraft/ping';
import type { HorizonsStatus } from '../../../lib/projects/horizons';

/**
 * Is the Minecraft server up (SPEC-bedrock-horizons.md, step F):
 *
 *   GET /api/minecraft/status  ->  { online: true, players, max } or { online: false }
 *
 * It asks the game server on this same machine, at most once in 30 seconds however many people look, and passes on two
 * counts: no player's name. Nothing in the request is read. Where there is no game (any machine but SERVER) it says offline;
 * NEXT_PUBLIC_MINECRAFT_DATA_SOURCE=mock gives a made-up answer instead, to look at the page with.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEEP_MS = 30_000;
const MADE_UP: HorizonsStatus = { online: true, players: 2, max: 20 };

let kept: { at: number; answer: Promise<HorizonsStatus> } | null = null;

async function ask(): Promise<HorizonsStatus> {
  const count = await pingMinecraft();
  return count ? { online: true, ...count } : { online: false };
}

export async function GET(): Promise<Response> {
  if (process.env.NEXT_PUBLIC_MINECRAFT_DATA_SOURCE === 'mock') return Response.json(MADE_UP, { headers: { 'cache-control': 'no-store' } });
  if (!kept || Date.now() - kept.at > KEEP_MS) kept = { at: Date.now(), answer: ask() };
  return Response.json(await kept.answer, { headers: { 'cache-control': 'no-store' } });
}
