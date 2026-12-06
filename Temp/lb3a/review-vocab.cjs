// The builder's review of the Haiku draft (2026-12-06): drops, fixed meanings, fixed families. Writes the draft back.
const fs = require('fs');
const file = process.argv[2];
const v = JSON.parse(fs.readFileSync(file, 'utf8'));
const drop = new Set(['cheap-build', 'expensive-build', 'good-in-low-elo', 'good-in-high-elo', 'outscale', 'early-pressure', 'finisher', 'fights-first', 'lane-swap-punish']);
const means = {
  'vs-melee': 'Does well against champions who must walk up close to fight.',
  'map-presence': 'Often shows up in other lanes and around objectives.',
  'area-damage': 'Hits several enemies at once with its attacks or spells.',
  'vs-invade': 'Holds its own jungle well when enemies come in to steal it.',
};
const family = { 'slow-heavy': 'style', 'stun-heavy': 'style', 'root-heavy': 'style', 'silence-heavy': 'style', 'knockup-heavy': 'style', 'teleport-reliant': 'style' };
const before = v.tags.length;
v.tags = v.tags.filter((t) => !drop.has(t.id)).map((t) => ({ ...t, means: means[t.id] ?? t.means, family: family[t.id] ?? t.family }));
for (const id of [...drop, ...Object.keys(means), ...Object.keys(family)]) if (!JSON.stringify(v).includes(`"${id}"`) && !drop.has(id)) throw new Error(`no tag ${id}`);
v.version = '2026-12-06-1';
fs.writeFileSync(file, JSON.stringify(v, null, 1) + '\n');
console.log(`${before} -> ${v.tags.length} tags, version ${v.version}`);
