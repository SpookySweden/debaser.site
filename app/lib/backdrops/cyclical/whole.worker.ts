import type { WholeAsked, WholeMade } from './whole-body';
import { readTable, strew } from './whole-points';

/** THE WHOLE's helper (`whole-body.ts`): a universe's file fetched, read and dealt out as points; one question, one answer. */
const scope = self as unknown as { onmessage: ((event: MessageEvent<WholeAsked>) => void) | null; postMessage(made: WholeMade, transfer: Transferable[]): void };
async function make({ n, url }: WholeAsked): Promise<WholeMade> {
  const answer = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!answer.ok || answer.body === null) return { n, body: null };
  // (The file is packed: unpacked here, so that no server has to know how.)
  const table = readTable(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return { n, body: table === null || table.n !== n ? null : strew(table) };
}
scope.onmessage = ({ data }) => {
  void make(data)
    .catch((): WholeMade => ({ n: data.n, body: null }))
    .then((made) => scope.postMessage(made, made.body === null ? [] : [made.body.at.buffer, made.body.thick.buffer, made.body.share.buffer, made.body.hot.buffer]));
};
