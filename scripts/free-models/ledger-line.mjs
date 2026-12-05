/*
 * The one-sentence free-model summary a lane pastes into its report (lever E, 2026-12-05):
 *   npm run ask -- ledger --line [--caller NAME] [--since 6h|30m|2d|today]
 * Read from the ledger only, so it can never claim more than the ledger shows: the Claude tokens counted are the ones the
 * switchboard credited when it answered (a reading job saves what Claude did not read, a drafting job what it did not write);
 * second opinions and reviews are extra looks and credit nothing; the idle filler's own calls are never a lane's.
 */

const EXTRA_LOOKS = new Set(['review', 'prereview', 'gemini', 'gpt', 'deepseek']);

/** "6h", "30m", "2d", "today" (since 00:00 UTC): the start as a time in ms, or null when it is not one of those. */
export function parseSince(text, now = Date.now()) {
  const word = String(text ?? '24h').trim().toLowerCase();
  if (word === 'today') {
    const d = new Date(now);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }
  const m = /^(\d{1,4})([mhd])$/.exec(word);
  if (!m) return null;
  return now - Number(m[1]) * { m: 60_000, h: 3_600_000, d: 86_400_000 }[m[2]];
}

const thousands = (n) => (n >= 1000 ? `${Math.round(n / 100) / 10}k`.replace(/\.0k$/, 'k') : String(n));

/** One sentence. `lines`: the ledger's lines. `caller`: only that session's calls (empty: every session; "filler": the idle filler). */
export function ledgerLine(lines, { caller = '', since = '24h', now = Date.now() } = {}) {
  const from = parseSince(since, now);
  const asked = from === null ? '24h' : String(since).trim().toLowerCase();
  const window = asked === 'today' ? 'today UTC' : `last ${asked}`;
  const start = from ?? parseSince('24h', now);
  const who = String(caller ?? '').trim();
  const rows = lines.filter((line) => {
    if (!line.kind || !line.at) return false;
    const when = Date.parse(line.at);
    if (!(when >= start && when <= now)) return false;
    const mine = String(line.caller ?? '');
    if (who) return mine.toLowerCase() === who.toLowerCase();
    return mine !== 'filler';
  });
  // Claude's own answers (a review on Luke's API credit) are not free models: counted apart, with their dollars.
  const paid = rows.filter((line) => line.ok && line.provider === 'claude');
  const answered = rows.filter((line) => line.ok && line.provider && line.provider !== 'claude');
  const failed = rows.filter((line) => !line.ok && line.why !== 'refused by the guard').length;
  const refused = rows.filter((line) => line.why === 'refused by the guard').length;
  const label = `Free models (${window}${who ? `, ${who}` : ''})`;
  const credit = `${paid.length} Claude-credit answer${paid.length === 1 ? '' : 's'}`;
  if (answered.length === 0 && failed === 0 && refused === 0) return `${label}: none used${paid.length ? ` (${credit} only)` : ''}.`;
  const by = new Map();
  for (const line of answered) by.set(line.provider, (by.get(line.provider) ?? 0) + 1);
  const providers = [...by].sort((a, b) => b[1] - a[1]).map(([name, n]) => `${name} ${n}`).join(', ');
  const extra = answered.filter((line) => EXTRA_LOOKS.has(line.kind)).length;
  const work = answered.length - extra;
  const saved = answered.reduce((sum, line) => sum + (Number(line.savedClaudeTokens) > 0 ? Number(line.savedClaudeTokens) : 0), 0);
  const usd = rows.reduce((sum, line) => sum + (Number(line.usd) > 0 ? Number(line.usd) : 0), 0);
  const parts = [];
  parts.push(answered.length ? `${answered.length} answer${answered.length === 1 ? '' : 's'} (${providers}): ${work} reading or drafting, ${extra} second opinion${extra === 1 ? '' : 's'} or review${extra === 1 ? '' : 's'}` : 'no free answers');
  parts.push(saved > 0 ? `about ${thousands(saved)} Claude tokens not read or written (second opinions count none)` : 'no Claude tokens counted as saved');
  if (failed) parts.push(`${failed} failed or skipped ${failed === 1 ? 'try' : 'tries'}`);
  if (refused) parts.push(`${refused} refused by the guard`);
  if (paid.length) parts.push(credit);
  if (usd > 0) parts.push(`Claude credit $${usd < 0.1 ? usd.toFixed(4) : usd.toFixed(2)}`);
  return `${label}: ${parts.join('; ')}.`;
}
