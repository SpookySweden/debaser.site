/*
 * LEAGUEBOT's rune numbers against Riot's live list (R1201-38; the coordinator's ruling: "a check that FAILS when Data
 * Dragon's patch is newer than the table's"). It asks the network, so it is its own script and never in the suite (no
 * `check-` in its name): run it by hand after a patch.
 *   node Temp/leaguebot-20-rune-patch-live.cjs
 * Fails (exit 1) when Data Dragon's newest patch is past the table's, naming the patch to read the numbers again on; and
 * when a rune on Riot's list has no line in the table, or a line's name no longer matches Riot's. Reads only Data Dragon,
 * a host LEAGUEBOT already uses; sends nothing.
 */
const fs = require('node:fs');
const path = require('node:path');

// RUNE_TABLE points it at another copy of the table (how its failing was proven: an older patch and a line taken out).
const TABLE = process.env.RUNE_TABLE || path.join(__dirname, '..', 'app', 'lib', 'leaguebot', 'runes', 'rune-numbers.ts');
const DDRAGON = 'https://ddragon.leagueoflegends.com';

async function json(url) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

const majorMinor = (patch) => patch.split('.').slice(0, 2).map(Number);
const newer = (a, b) => {
  const [am, an] = majorMinor(a);
  const [bm, bn] = majorMinor(b);
  return am > bm || (am === bm && an > bn);
};

(async () => {
  const source = fs.readFileSync(TABLE, 'utf8');
  const tablePatch = /RUNE_NUMBERS_PATCH = '([\d.]+)'/.exec(source)?.[1];
  if (!tablePatch) throw new Error('RUNE_NUMBERS_PATCH not found in rune-numbers.ts');
  const lines = new Map();
  for (const match of source.matchAll(/\{\s*id: (\d+),\s*name: (?:'([^']*)'|"([^"]*)")/g)) lines.set(Number(match[1]), (match[2] ?? match[3]).replace(/\\u2019/g, '’'));
  const versions = await json(`${DDRAGON}/api/versions.json`);
  const live = versions.find((v) => /^\d+\.\d+\.\d+$/.test(v));
  const trees = await json(`${DDRAGON}/cdn/${live}/data/en_US/runesReforged.json`);
  const problems = [];
  if (newer(live, tablePatch)) problems.push(`Data Dragon is on ${live}, the table on ${tablePatch}: read the numbers again from Riot's text for ${live} and write ${live} on the table.`);
  let seen = 0;
  for (const tree of trees) {
    for (const slot of tree.slots) {
      for (const rune of slot.runes) {
        seen += 1;
        if (!lines.has(rune.id)) problems.push(`${rune.name} (${rune.id}) is on Riot's list with no line in the table: it says NOT COUNTED until one is written.`);
        else if (lines.get(rune.id) !== rune.name) problems.push(`${rune.id} is "${lines.get(rune.id)}" in the table and "${rune.name}" on Riot's list.`);
      }
    }
  }
  console.log(`Data Dragon ${live}: ${seen} runes; the table: ${lines.size} lines on ${tablePatch}.`);
  if (problems.length) {
    for (const problem of problems) console.log(`FAIL ${problem}`);
    process.exit(1);
  }
  console.log('ok - the table is on the newest patch and has a line for every rune, each under Riot’s name');
})().catch((error) => {
  console.log(`could not ask Data Dragon: ${error.message}`);
  process.exit(2);
});
