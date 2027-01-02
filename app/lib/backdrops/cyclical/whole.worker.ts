import type { WholeAsked, WholeMade } from './whole-body';
import { matterOf } from './whole-matter';
import { readTable, strew } from './whole-points';

/** THE WHOLE's helper (`whole-body.ts`): a universe's file fetched, read and made ready, as cloth or as points; one question, one answer. */
const scope = self as unknown as { onmessage: ((event: MessageEvent<WholeAsked>) => void) | null; postMessage(made: WholeMade, transfer: Transferable[]): void };
async function make({ n, url, wants }: WholeAsked): Promise<WholeMade> {
  const answer = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!answer.ok || answer.body === null) return { n, body: null, cloth: null };
  // (The file is packed: unpacked here, so that no server has to know how.)
  const table = readTable(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (table === null || table.n !== n) return { n, body: null, cloth: null };
  return wants === 'cloth' ? { n, body: null, cloth: matterOf(table) } : { n, body: strew(table), cloth: null };
}
scope.onmessage = ({ data }) => {
  void make(data)
    .catch((): WholeMade => ({ n: data.n, body: null, cloth: null }))
    .then((made) => scope.postMessage(made, [made.body?.at, made.body?.thick, made.body?.share, made.body?.hot, made.cloth?.home, made.cloth?.which, made.cloth?.dots, made.cloth?.pieces, made.cloth?.balls].flatMap((list) => (list === undefined ? [] : [list.buffer]))));
};
