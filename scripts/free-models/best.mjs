/*
 * WHO IS FASTEST AND BEST FOR WHAT, right now (lever E 4, 2026-12-05):
 *   npm run ask -- best [--days 3] [--all]
 * Read from the ledger only: per kind of job, each provider's answered share and median seconds over the last days, the
 * fastest one that is also reliable, and the order the pool really asks in. It only PRINTS: no route is changed by it, and
 * the gaming PC's model is shown as it is in the ledger (it is kept off by free-models.off; this never turns it on).
 */

const median = (numbers) => {
  const sorted = numbers.filter((n) => typeof n === 'number' && n >= 0).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
};

/** At least this many answers, and this share of the tries answered, before a provider is called "reliable". */
export const MIN_ANSWERS = 3;
export const MIN_SHARE = 0.7;

/**
 * The table, as lines. `lines`: the ledger; `chains`: { kind: [provider, ...] } (the pool's own order); `idle`: the idle
 * filler's own calls are left out (they are not a lane's work and ask the cheapest way).
 */
export function bestTable(lines, { days = 3, now = Date.now(), chains = {}, all = false } = {}) {
  const from = now - days * 86_400_000;
  const rows = lines.filter((line) => line.kind && line.provider && (all || line.caller !== 'filler') && Date.parse(line.at) >= from && Date.parse(line.at) <= now);
  const out = [`Who answers what (ledger, last ${days} day${days === 1 ? '' : 's'}, ${all ? 'every caller, the idle filler included, so each provider has a speed to compare' : "sessions only; the idle filler's own calls are left out"}):`];
  if (!rows.length) return [...out, '  no session calls in that time: nothing to compare yet.'];
  const kinds = [...new Set(rows.map((row) => row.kind))].sort();
  for (const kind of kinds) {
    const ofKind = rows.filter((row) => row.kind === kind);
    const providers = [...new Set(ofKind.map((row) => row.provider))];
    const stats = providers.map((name) => {
      const mine = ofKind.filter((row) => row.provider === name);
      const answered = mine.filter((row) => row.ok);
      return { name, tries: mine.length, answered: answered.length, seconds: median(answered.map((row) => row.seconds)) };
    });
    stats.sort((a, b) => (a.seconds ?? 1e9) - (b.seconds ?? 1e9));
    const reliable = stats.filter((s) => s.answered >= MIN_ANSWERS && s.answered / s.tries >= MIN_SHARE && s.seconds !== null);
    const fastest = reliable[0];
    out.push(`  ${kind}: ${ofKind.filter((row) => row.ok).length}/${ofKind.length} answered. ${fastest ? `Fastest reliable: ${fastest.name} (${fastest.seconds} s, ${fastest.answered}/${fastest.tries}).` : `No provider has ${MIN_ANSWERS} answers at ${Math.round(MIN_SHARE * 100)}% or better yet.`}`);
    for (const s of stats) out.push(`      ${s.name.padEnd(13)} ${String(s.answered).padStart(3)}/${String(s.tries).padEnd(3)} answered   median ${s.seconds === null ? '-' : `${s.seconds} s`}`);
    if (chains[kind]) out.push(`      the pool asks, in this order: ${chains[kind].join(', ')}${fastest && chains[kind][0] !== fastest.name && chains[kind].includes(fastest.name) ? `  (${fastest.name} is the fastest reliable one but not first: a route change to weigh with the coordinator, not made here)` : ''}`);
  }
  return out;
}
