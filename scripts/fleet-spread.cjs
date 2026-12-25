/*
 * How the fleet spreads checks over computers (scripts/fleet.cjs), so that the last one is done as early as it can be. Pure: names and what is known of them in, lists of names out.
 *
 * A computer runs three checks side by side on four processors, which does the work of about two and a half; checks that share something (a compile folder, Temp files, a port: `chainOf`, the runner's own
 * `--plan`) go one after another there, and those that time themselves (`alone`) come last, one by one. So a computer is done after the longest of its chains or its share of the sum, whichever is more, and then
 * those alone. The longest check goes first, each to the computer that is done soonest with it.
 */
const SIDE = 2.4;
/** A check nobody has timed yet: rather too long than too short (the newest ones are the long ones). */
const UNKNOWN = 60;

const doneAt = (bin) => Math.max(bin.side / SIDE, ...bin.chains.values(), 0) + bin.alone;

function spread(names, count, { times = {}, chainOf = new Map(), alone = new Set() } = {}) {
  const seconds = (name) => times[name] ?? UNKNOWN;
  const bins = Array.from({ length: Math.max(1, Math.min(count, names.length)) }, () => ({ names: [], side: 0, alone: 0, chains: new Map() }));
  const put = (bin, name) => {
    const s = seconds(name);
    if (alone.has(name)) return { ...bin, names: [...bin.names, name], alone: bin.alone + s };
    const chain = chainOf.get(name) ?? name;
    return { ...bin, names: [...bin.names, name], side: bin.side + s, chains: new Map(bin.chains).set(chain, (bin.chains.get(chain) ?? 0) + s) };
  };
  for (const name of [...names].sort((a, b) => seconds(b) - seconds(a) || (a < b ? -1 : 1))) {
    let best = 0;
    let [least, sum] = [Infinity, Infinity];
    bins.forEach((bin, i) => {
      const [at, all] = [doneAt(put(bin, name)), bin.side + bin.alone];
      if (at < least - 1e-9 || (at < least + 1e-9 && all < sum)) [best, least, sum] = [i, at, all];
    });
    bins[best] = put(bins[best], name);
  }
  return bins.filter((bin) => bin.names.length > 0).map((bin) => ({ names: bin.names, seconds: Math.round(doneAt(bin)) }));
}

/** What the runner's `--plan` says of who shares with whom: `chainOf` by name, and those that run alone. */
function readPlan(text) {
  const [chainOf, alone] = [new Map(), new Set()];
  for (const line of text.split('\n')) {
    const names = line.match(/check-[\w-]+\.cjs/g) ?? [];
    if (line.startsWith('alone, after the rest:')) for (const name of names) alone.add(name);
    else if (/^\s*\d+ {2}check-/.test(line)) for (const name of names) chainOf.set(name, names[0]);
  }
  return { chainOf, alone };
}

module.exports = { SIDE, UNKNOWN, readPlan, spread };
