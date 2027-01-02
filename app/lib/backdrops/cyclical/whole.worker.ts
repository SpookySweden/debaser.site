import type { WholeAsked, WholeMade } from './whole-body';
import { keep, keyOfMade, kept } from './whole-keep';
import { matterOf } from './whole-matter';
import { readTable, strew } from './whole-points';

/** THE WHOLE's helper (`whole-body.ts`): a universe's file fetched, read and made ready, as cloth or as points, or taken as it was laid by the last time (`whole-keep.ts`); one question, one answer, and then it ends by itself. */
const scope = self as unknown as { onmessage: ((event: MessageEvent<WholeAsked>) => void) | null; postMessage(made: WholeMade, transfer: Transferable[]): void; close(): void };
async function make({ n, url, wants }: WholeAsked): Promise<WholeMade> {
  const answer = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!answer.ok || answer.body === null) return { n, body: null, cloth: null };
  // (The file is packed: unpacked here, so that no server has to know how.)
  const table = readTable(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (table === null || table.n !== n) return { n, body: null, cloth: null };
  return wants === 'cloth' ? { n, body: null, cloth: matterOf(table) } : { n, body: strew(table), cloth: null };
}
const given = (made: WholeMade): ArrayBuffer[] => [made.body?.at, made.body?.thick, made.body?.share, made.body?.hot, made.cloth?.home, made.cloth?.which, made.cloth?.dots, made.cloth?.pieces, made.cloth?.balls].flatMap((list) => (list === undefined ? [] : [list.buffer as ArrayBuffer]));
async function answer(data: WholeAsked): Promise<void> {
  const key = keyOfMade(data.url, data.wants);
  const had = await kept(key);
  if (had !== null) return scope.postMessage(had, given(had));
  const made = await make(data).catch((): WholeMade => ({ n: data.n, body: null, cloth: null }));
  // (Copied for the shelf first, then handed over: what is handed over is gone from here. The copying is a small part of a second, the writing goes on behind it.)
  const laid = made.body === null && made.cloth === null ? null : keep(key, { ...made, body: made.body && { ...made.body }, cloth: made.cloth && { ...made.cloth } });
  if (laid !== null) await Promise.race([laid, new Promise((done) => setTimeout(done, 400))]);
  scope.postMessage(made, given(made));
  await laid;
}
scope.onmessage = ({ data }) => void answer(data).finally(() => scope.close());
