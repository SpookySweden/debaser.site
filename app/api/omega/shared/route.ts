// Owner: ONE SHARED UNIVERSE (`app/lib/backdrops/shared-universe/`).
import { randomUUID } from 'node:crypto';
import { CYCLE_EPOCH } from '../../../lib/backdrops/cyclical/cycle';
import type { Ask } from '../../../lib/backdrops/shared-universe/deeds';
import { keep, readKept } from '../../../lib/backdrops/shared-universe/kept';
import { newsOf, take, tick, type Keeper } from '../../../lib/backdrops/shared-universe/keeper';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';

/**
 * The line of ONE SHARED UNIVERSE, for pages opened with `?shared=1`:
 *
 *   GET  /api/omega/shared          -> 200, an event stream that stays open: the whole list at once, then what changes, and a breath every 15 s;
 *                                      429 past 6 open ones from one address, 503 past 400 in all
 *   GET  /api/omega/shared?hour=1   -> 200 { now }: SERVER's hour, in ms
 *   POST /api/omega/shared  { hole?: { id, x, y }, work?: 'world' | 'storm' | 'deed' | '' }
 *                                   -> 200 { ok: true } or { ok: false, why, wait }; 400 for anything else; 429 past 60 a minute from one address
 *
 * The list is in this process's memory, and what stands of it in one small file over a restart (`kept.ts`): no table, and who did what is never said or written down.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const [BREATH, MOST, MOST_EACH] = [15_000, 400, 6];
type Ear = { who: string; heard: number; say: (text: string) => void };
type House = { keeper: Keeper; ears: Set<Ear>; here: number; beat: ReturnType<typeof setInterval> | null; breathed: number; /** What is to be written down, and when it last was. */ fresh: boolean; wrote: number };
// (Kept on the process, not in the file: a page of the site built by itself has a copy of its own of every file.)
const held = globalThis as { __sharedUniverse?: House };
const realNow = (): number => (Date.now() - CYCLE_EPOCH) / 1000;
const house = (): House => (held.__sharedUniverse ??= { keeper: readKept(randomUUID().slice(0, 8), realNow()), ears: new Set(), here: 0, beat: null, breathed: 0, fresh: false, wrote: 0 });
const perMinute = makeRateLimiter(60, 60_000);
const HEADERS = { 'Cache-Control': 'no-store, no-transform', 'X-Content-Type-Options': 'nosniff' };
const answer = (status: number, body: unknown): Response => Response.json(body, { status, headers: HEADERS });

function tell(h: House, real: number): void {
  h.here = h.ears.size;
  for (const ear of h.ears) {
    ear.say(`data: ${JSON.stringify(newsOf(h.keeper, real, h.here, ear.heard))}\n\n`);
    ear.heard = h.keeper.turns[h.keeper.turns.length - 1]?.at ?? 0;
  }
}
/** Once a second while anybody listens: what has run out, and who came or went. */
function beat(h: House): void {
  const real = realNow();
  const turned = tick(h.keeper, real);
  if (turned || h.here !== h.ears.size) tell(h, real);
  h.fresh ||= turned;
  if (h.fresh && Date.now() - h.wrote > 5000) {
    [h.fresh, h.wrote] = [false, Date.now()];
    keep(h.keeper);
  }
  if (Date.now() - h.breathed > BREATH) {
    h.breathed = Date.now();
    for (const ear of h.ears) ear.say(':\n\n');
  }
  if (h.ears.size === 0 && h.keeper.work.size === 0 && !h.fresh && h.beat !== null) {
    clearInterval(h.beat);
    h.beat = null;
  }
}
const elsewhere = (request: Request): boolean => {
  const site = request.headers.get('sec-fetch-site');
  return site !== null && site !== 'same-origin';
};

export function GET(request: Request): Response {
  if (elsewhere(request)) return answer(403, { why: 'not from this site' });
  if (new URL(request.url).searchParams.has('hour')) return answer(200, { now: Date.now() });
  const h = house(), who = clientAddress(request.headers);
  if ([...h.ears].filter((ear) => ear.who === who).length >= MOST_EACH) return answer(429, { why: 'too many open' });
  if (h.ears.size >= MOST) return answer(503, { why: 'full' });
  const words = new TextEncoder();
  let ear: Ear | null = null;
  const leave = (): void => {
    if (ear !== null) h.ears.delete(ear);
    ear = null;
  };
  const stream = new ReadableStream<Uint8Array>({
    start(line) {
      ear = {
        who,
        heard: -Infinity,
        say: (text) => {
          try {
            // (One that no longer reads is let go, not kept for.)
            if ((line.desiredSize ?? 0) < -200) throw new Error('not read');
            line.enqueue(words.encode(text));
          } catch {
            leave();
          }
        },
      };
      h.ears.add(ear);
      h.beat ??= setInterval(() => beat(h), 1000);
      tick(h.keeper, realNow());
      ear.say('retry: 3000\n\n');
      tell(h, realNow());
      request.signal.addEventListener('abort', () => {
        leave();
        try {
          line.close();
        } catch {
          // (Closed already.)
        }
      });
    },
    cancel: leave,
  });
  return new Response(stream, { headers: { ...HEADERS, 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' } });
}

export async function POST(request: Request): Promise<Response> {
  if (elsewhere(request)) return answer(403, { why: 'not from this site' });
  const who = clientAddress(request.headers);
  if (!perMinute.allow(who)) return answer(429, { ok: false, why: 'soon', wait: 30 });
  const text = await request.text().catch(() => '');
  let ask: Ask | null = null;
  try {
    const read = text.length < 400 ? (JSON.parse(text) as unknown) : null;
    if (typeof read === 'object' && read !== null && !Array.isArray(read)) ask = read as Ask;
  } catch {
    ask = null;
  }
  if (ask === null || (ask.hole !== undefined && (typeof ask.hole !== 'object' || ask.hole === null))) return answer(400, { ok: false, why: 'bad', wait: 0 });
  const h = house(), real = realNow();
  const said = take(h.keeper, who, ask, real);
  if (said.ok) {
    h.fresh = true;
    h.beat ??= setInterval(() => beat(h), 1000);
    tell(h, real);
  }
  return answer(said.ok || said.why !== 'bad' ? 200 : 400, said);
}
