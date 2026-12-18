/**
 * A prereview of a diff too big for one model's window, read in chunks by file (TOOLING-1218, 2026-12-18; coordinator-1218's
 * GO after the day's ledger: 59 of 77 prereviews found no free model, the PC's own model was not in the chain and nothing split
 * a range). Each chunk (chunkDiff, at most CHUNK_CHARS) is asked as a `prereview` with the PC's model first and the hosted
 * ones after (PREREVIEW_CHUNK_CHAIN), one at a time (one GPU); the points are merged under their files. A chunk nobody could
 * read is named, never hidden. The guard runs on every chunk as it does on a whole diff.
 */
import { chunkDiff } from './switchboard.mjs';

/** About 8,600 tokens: fits the PC's window (12,288 tokens, 1,500 kept for the answer) with room for the instructions. */
export const CHUNK_CHARS = 30_000;
/** More than this many chunks is not a first read any more: the range is refused, naming its biggest files. */
export const MAX_CHUNKS = 24;
/** What a prereview of this many characters may be (200,000 for one model; chunks lift it). */
export const CHUNKED_MOST_CHARS = 700_000;

const pointLines = (text) => String(text).split(/\r?\n/).filter((line) => /^\s*(?:[-*]|\d+[.)])\s+\S/.test(line));

/**
 * `{ ok, text, points, provider, model, seconds, tried, chunks, notRead }`. ok is false only when no chunk could be read.
 * `ask(chunk, n)` is the board's own ask (so a test can stand in for it).
 */
export async function prereviewChunks({ board, text, question = '', chunkChars = CHUNK_CHARS, maxChunks = MAX_CHUNKS, ask }) {
  const chunks = chunkDiff(text, chunkChars);
  if (chunks.length > maxChunks) {
    const biggest = chunks.flatMap((c) => c.files).slice(0, 5).join(', ');
    return { ok: false, refused: `too big to read even in chunks (${chunks.length} chunks of at most ${chunkChars} characters, ${maxChunks} at most): give a smaller range; the first files are ${biggest}`, tried: [] };
  }
  const read = ask ?? ((chunk) => board.ask('prereview', { question, text: chunk.text, privacy: 'outside-ok', localFirst: true }));
  const done = [];
  for (let n = 0; n < chunks.length; n += 1) {
    const answer = await read(chunks[n], n);
    done.push({ n, chunk: chunks[n], answer });
  }
  const readOk = done.filter((d) => d.answer && d.answer.ok);
  const notRead = done.filter((d) => !(d.answer && d.answer.ok));
  const by = {};
  for (const d of readOk) by[d.answer.provider] = (by[d.answer.provider] ?? 0) + 1;
  const who = Object.entries(by).map(([name, count]) => `${name} ${count}`).join(', ');
  const lines = [`Read in ${chunks.length} chunks by file: cross-file problems may be missed.${notRead.length ? ` ${notRead.length} of ${chunks.length} NOT READ (named below).` : ''}`];
  let points = 0;
  for (const d of done) {
    const label = `chunk ${d.n + 1} of ${chunks.length} (${d.chunk.files.join(', ')})`;
    if (d.answer && d.answer.ok) {
      const found = pointLines(d.answer.text);
      points += found.length;
      lines.push('', `## ${label}: ${d.answer.provider} ${d.answer.model ?? ''}`.trimEnd(), found.length ? found.join('\n') : 'nothing found');
    } else {
      const why = ((d.answer && d.answer.tried) || []).map((t) => `${t.provider}: ${t.why}`).join('; ') || 'no free model available';
      lines.push('', `## ${label}: NOT READ`, why);
    }
  }
  const seconds = Math.round(readOk.reduce((sum, d) => sum + (Number(d.answer.seconds) || 0), 0) * 10) / 10;
  const tried = notRead.flatMap((d) => (d.answer && d.answer.tried) || []);
  if (readOk.length === 0) return { ok: false, tried, chunks: chunks.length, notRead: notRead.length, text: lines.join('\n') };
  return { ok: true, text: lines.join('\n'), points, provider: `${who} (${chunks.length} chunks)`, model: '', seconds, tried, chunks: chunks.length, notRead: notRead.length };
}
