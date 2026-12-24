import { brotliCompress, constants } from 'node:zlib';
import { promisify } from 'node:util';

/**
 * TAG STATION's map as the graph route sends it (R1130-54). The map is held for 10 minutes (graph-shared.ts), but the route used to turn all 4 MB of it into text on
 * EVERY request (about 100 ms with the whole site waiting: stringify is synchronous), and the edge then packed it again. Now each held copy is turned into text once, and
 * packed once, and every asker shares both. SERVER ONLY.
 *
 * Never blocks the one Node process: packing is the async zlib call at quality 5 (measured on the real map, 2026-12-01: about 380 ms in a worker thread for 556 KB; quality
 * 9 was 2 s for 516 KB, 4 was 250 ms for 606 KB, 6 was 650 ms for 544 KB). The asker who comes before the pack is ready gets the text at once, and everyone meanwhile
 * shares the one pack in progress. A pack that fails is not retried for that copy: the text answers, and the visitor sees nothing.
 */
const brotli = promisify(brotliCompress);
const QUALITY = 5;

export type GraphAnswer = { text: string; packed: Buffer | null };
export type Pack = (text: string) => Promise<Buffer>;

const packBrotli: Pack = (text) => brotli(Buffer.from(text, 'utf8'), { params: { [constants.BROTLI_PARAM_QUALITY]: QUALITY } });

type Entry = { text: string; packed: Buffer | null };

/** Keyed by the held map's own object, so a rebuilt map gets its own answer and the old one goes with it. */
const answers = new WeakMap<object, Entry>();

/** The map as text, and as packed bytes once they are ready (null until then, and for good if packing failed). `pack` is for the check. */
export function graphAnswer(graph: object, pack: Pack = packBrotli): GraphAnswer {
  let entry = answers.get(graph);
  if (entry === undefined) {
    const made: Entry = { text: JSON.stringify(graph), packed: null };
    entry = made;
    answers.set(graph, made);
    pack(made.text)
      .then((bytes) => {
        made.packed = bytes;
      })
      .catch(() => undefined);
  }
  return { text: entry.text, packed: entry.packed };
}

/** The graph route's 200: the packed bytes for a browser that takes brotli once they are ready, the text otherwise. Same JSON either way (fetch unpacks it itself). */
export function graphResponse(graph: object, acceptEncoding: string | null, pack?: Pack): Response {
  const { text, packed } = graphAnswer(graph, pack);
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=300', Vary: 'Accept-Encoding' };
  if (packed !== null && acceptsBrotli(acceptEncoding)) {
    return new Response(new Uint8Array(packed), { status: 200, headers: { ...headers, 'Content-Encoding': 'br', 'Content-Length': String(packed.length) } });
  }
  return new Response(text, { status: 200, headers });
}

/** Whether the browser said it takes brotli (`br`, not turned off with q=0). */
export function acceptsBrotli(header: string | null): boolean {
  if (header === null) return false;
  return header.split(',').some((part) => {
    const [token, ...params] = part.trim().toLowerCase().split(';');
    if (token.trim() !== 'br') return false;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    return q === undefined ? true : Number(q.slice(2)) > 0;
  });
}
