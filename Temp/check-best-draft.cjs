const path = require("path");
const { pathToFileURL } = require("url");

let passed = 0, failed = 0;
const ok = (label, good, detail = "") => { if (good) passed += 1; else { failed += 1; console.log("FAIL " + label + (detail ? ": " + detail : "")); } };

(async () => {
  const mod = await import(pathToFileURL(path.resolve(__dirname, "..", "scripts/free-models/best.mjs")).href);
  const { MIN_ANSWERS, MIN_SHARE, bestTable } = mod;

  const NOW = Date.parse("2026-12-05T12:00:00Z");
  const at = (hoursAgo) => new Date(NOW - hoursAgo * 3600000).toISOString();
  const row = (o) => ({ kind: "code", provider: "a", ok: true, seconds: 5, at: at(1), caller: "session", ...o });
  const many = (n, o) => Array.from({ length: n }, () => row(o));
  const run = (lines, opts = {}) => bestTable(lines, { now: NOW, ...opts });
  const text = (lines, opts) => run(lines, opts).join("\n");

  // constants
  ok("MIN_ANSWERS is 3", MIN_ANSWERS === 3, String(MIN_ANSWERS));
  ok("MIN_SHARE is 0.7", MIN_SHARE === 0.7, String(MIN_SHARE));

  // empty / missing
  const e = run([]);
  ok("empty ledger gives header plus the nothing-to-compare line", e.length === 2 && /nothing to compare yet/.test(e[1]), JSON.stringify(e));
  ok("header says last 3 days by default", /last 3 days/.test(e[0]), e[0]);
  ok("days=1 uses singular 'day'", /last 1 day[^s]/.test(run([], { days: 1 })[0]), run([], { days: 1 })[0]);
  ok("header says sessions only when all is false", /sessions only/.test(e[0]), e[0]);
  ok("header mentions idle filler included when all is true", /idle filler included/.test(run([], { all: true })[0]), run([], { all: true })[0]);
  let threw = false;
  try { bestTable([], undefined); } catch { threw = true; }
  ok("bestTable works with options omitted", !threw);

  // filtering
  ok("rows without kind are ignored", run([row({ kind: undefined })]).length === 2);
  ok("rows without provider are ignored", run([row({ provider: "" })]).length === 2);
  ok("filler calls are left out by default", run([row({ caller: "filler" })]).length === 2);
  ok("filler calls counted with all=true", /code: 1\/1 answered/.test(text([row({ caller: "filler" })], { all: true })), text([row({ caller: "filler" })], { all: true }));
  ok("rows older than window are left out", run([row({ at: at(73) })]).length === 2);
  ok("row just inside window is kept", run([row({ at: at(71) })]).length > 2);
  ok("rows in the future are left out", run([row({ at: at(-1) })]).length === 2);
  ok("row exactly at now is kept", run([row({ at: new Date(NOW).toISOString() })]).length > 2);
  ok("row with unparseable date is left out", run([row({ at: "garbage" })]).length === 2);

  // reliability boundaries
  const three = many(3, { provider: "a" });
  ok("3 answers of 3 is reliable", /Fastest reliable: a \(5 s, 3\/3\)/.test(text(three)), text(three));
  ok("2 answers of 2 is not reliable (below MIN_ANSWERS)", /No provider has 3 answers at 70% or better yet/.test(text(many(2))), text(many(2)));
  const share70 = [...many(7, {}), ...many(3, { ok: false })];
  ok("share exactly 0.7 counts as reliable", /Fastest reliable: a \(5 s, 7\/10\)/.test(text(share70)), text(share70));
  const share69 = [...many(2, {}), ...many(1, { ok: false }), ...many(0, {})];
  ok("3 answers of 5 (0.6) is not reliable", !/Fastest reliable/.test(text([...many(3, {}), ...many(2, { ok: false })])));
  ok("69/100 is not reliable", !/Fastest reliable/.test(text([...many(69, {}), ...many(31, { ok: false })])));

  // median
  const med = [1, 9, 5].map((s) => row({ seconds: s }));
  ok("median of 1,9,5 is 5", /median 5 s/.test(text(med)), text(med));
  const med4 = [1, 2, 3, 4].map((s) => row({ seconds: s }));
  ok("median of even count takes upper-middle (3)", /median 3 s/.test(text(med4)), text(med4));
  const failedSlow = [...many(3, { seconds: 2 }), row({ ok: false, seconds: 999 })];
  ok("failed calls' seconds do not feed the median", /median 2 s/.test(text(failedSlow)), text(failedSlow));
  const noSecs = many(3, { seconds: undefined });
  const tNo = text(noSecs);
  ok("answers without seconds show '-' median", /median -/.test(tNo), tNo);
  ok("answers without seconds are never 'fastest reliable'", /No provider has/.test(tNo), tNo);
  ok("negative seconds are ignored in the median", /median 4 s/.test(text([row({ seconds: -5 }), row({ seconds: 4 }), row({ seconds: 4 }), row({ seconds: 4 })])));

  // ordering and fastest
  const two = [...many(3, { provider: "slow", seconds: 20 }), ...many(3, { provider: "fast", seconds: 2 })];
  const t2 = run(two);
  ok("fastest reliable picks the quicker provider", /Fastest reliable: fast/.test(t2[1]), t2[1]);
  ok("stats list the fast provider before the slow one", t2.findIndex((l) => /^\s+fast/.test(l)) < t2.findIndex((l) => /^\s+slow/.test(l)), t2.join("|"));
  const unrelFast = [...many(1, { provider: "fast", seconds: 1 }), ...many(3, { provider: "slow", seconds: 20 })];
  ok("an unreliable faster provider is skipped for a reliable one", /Fastest reliable: slow/.test(text(unrelFast)), text(unrelFast));
  const mixed = [row({ provider: "x", ok: false }), ...many(3, { provider: "y" })];
  ok("provider with no answers sorts after one with answers", run(mixed).findIndex((l) => /^\s+y/.test(l)) < run(mixed).findIndex((l) => /^\s+x/.test(l)));

  // kinds
  const kinds = [row({ kind: "zeta" }), row({ kind: "alpha" })];
  const tk = run(kinds);
  ok("kinds are sorted alphabetically", tk.findIndex((l) => /^ {2}alpha:/.test(l)) < tk.findIndex((l) => /^ {2}zeta:/.test(l)), tk.join("|"));
  ok("kind summary counts answered/total", /code: 1\/2 answered/.test(text([row(), row({ ok: false })])), text([row(), row({ ok: false })]));

  // chains
  ok("no chain line when kind has no chain", !/the pool asks/.test(text(two)));
  const tc = text(two, { chains: { code: ["slow", "fast"] } });
  ok("chain line lists the pool's order", /the pool asks, in this order: slow, fast/.test(tc), tc);
  ok("flags fastest reliable when not first in chain", /fast is the fastest reliable one but not first/.test(tc), tc);
  const tc2 = text(two, { chains: { code: ["fast", "slow"] } });
  ok("no flag when fastest is already first", !/not first/.test(tc2), tc2);
  const tc3 = text(two, { chains: { code: ["slow"] } });
  ok("no flag when fastest is absent from chain", !/not first/.test(tc3), tc3);

  console.log("best: " + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})();
