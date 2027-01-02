import { LAND_FILES } from './fly-the-land-names';
import { VALLEY_AT, VALLEY_FILES } from './fly-the-land-names-valley';
import type { Part, Things } from './starfieldplus/terrain/round/near';
import { cutTiles } from './starfieldplus/terrain/round/call-up';
import type { Three } from './starfieldplus/terrain/round/squares';

/** A name as THE VALLEY's own: its files lie on SERVER (`land-shelf.ts`), not in `public/`. */
export const ofValley = (name: string): string => `valley:${name}`;
/** FLY THE LAND: how its files lie (`public/land/`): a number (how long the head is), the head as text, a gzipped body. */
export async function file(name: string): Promise<Opened> {
  // (By what is in it: browsers and Cloudflare keep a file for hours under its name, and an old one beside new ones is no land.)
  if (name.startsWith('valley:')) return valleyFile(name.slice(7));
  const sha = LAND_FILES[name];
  if (sha === undefined) throw new Error(`${name}: not one of this build's files`);
  const got = await fetch(`/land/${name}?v=${sha}`);
  if (!got.ok) throw new Error(`${name}: ${got.status}`);
  return opened(await got.arrayBuffer());
}
/** ...and one of THE VALLEY's. */
async function valleyFile(name: string): Promise<Opened> {
  const sum = VALLEY_FILES[name]; if (sum === undefined) throw new Error(`${name}: not one of this build's files`);
  const came = await fetch(`/api/omega/land/${VALLEY_AT}/${name}?v=${sum}`); if (!came.ok) throw new Error(`${name}: ${came.status}`); return opened(await came.arrayBuffer());
}
export type Opened = { head: string; body: ArrayBuffer; /** Its body once more. */ unpack: () => Promise<ArrayBuffer> };
/** One of them out of its bytes. */
export async function opened(all: ArrayBuffer): Promise<Opened> {
  const long = new DataView(all).getUint32(0, true);
  const packed = new Blob([new Uint8Array(all, 4 + long)]), unpack = (): Promise<ArrayBuffer> => new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return { head: new TextDecoder().decode(new Uint8Array(all, 4, long)), body: await unpack(), unpack };
}
/** Their bytes were sorted by place in a row of `wide` bytes: put back in order. */
function sorted(a: ArrayBuffer, wide: number): ArrayBuffer {
  const s = new Uint8Array(a), b = new Uint8Array(s.length), m = s.length / wide;
  for (let k = 0; k < s.length; k += 1) b[k] = s[(k % wide) * m + Math.floor(k / wide)];
  return b.buffer;
}
/** What stands and lies at the landing, all of it ready for the drawer: put in order and cut into tiles. (Over half a second's work: `fly-the-land.worker.ts` does it, so that the sky goes on.) */
export async function things(from: string | ArrayBuffer): Promise<Things> {
  const t = await (typeof from === 'string' ? file(from) : opened(from)), list = JSON.parse(t.head) as { at: Three; parts: Part[]; rows: number; water?: { parts: number[][]; reach: number; level: number } }, cut = list.rows * 32;
  const all: Things = { at: list.at, parts: list.parts, body: sorted(t.body.slice(0, cut), 32), water: list.water && { ...list.water, body: sorted(t.body.slice(cut), 40) } };
  // (In their tiles they are all there is: the rows they came in, 46 MB, are needed by nobody after this.)
  return { ...all, cut: cutTiles(all), body: new ArrayBuffer(0) };
}
