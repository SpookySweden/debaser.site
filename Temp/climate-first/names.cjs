/**
 * WHICH WORLDS THE LAND'S CHECKS AND PICTURES NAME, by their body's own name. `temperate:8` is the eighth world of a name: once names come last that is another world,
 * so every such word is turned into its body here, by the rule of names as it was. node Temp/climate-first/names.cjs  (prints the list; the lines of KEPT_WORLDS were written from it)
 */
const fs = require('node:fs'); const path = require('node:path');
const { makeLoader, ROOT, TERRAIN } = require('../terrain-bake2/loader.cjs');
const SF = path.join(TERRAIN, '..');
const KINDS = 'temperate|ocean|desert|ice|volcanic|airless|metal|eye|drowned|salt|shattered';
const get = makeLoader(); const P = get(path.join(TERRAIN, 'planet.ts')); const all = get(path.join(SF, 'bodies.ts')).makeBodies(get(path.join(SF, 'universe.ts')).makeUniverse());
const table = (years) => { for (const k of Object.keys(P.NEW_KINDS)) P.NEW_KINDS[k] = years; const t = {}; for (const s of all) for (const b of s.bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue; (t[P.worldBasics(b, s.suns[0]).kind] ??= []).push(b.id); } return t; };
const plain = table(false), aged = table(true); table(false);
const files = [...fs.readdirSync(path.join(ROOT, 'Temp')).filter((n) => /^check-(terrain|round|land|canyons|deltas|dunes|ice|thirst|who|seas|great|reefs|fire|valley|metre|beds|deep|starfield-terrain|calm|dig|choose|fly)/.test(n)).map((n) => path.join('Temp', n))];
for (const d of ['round-ground', 'lands-together', 'lands-together-2', 'terrain-readable']) for (const n of fs.readdirSync(path.join(ROOT, 'Temp', d))) if (n.endsWith('.cjs')) files.push(path.join('Temp', d, n));
const kept = new Map(); const add = (id, why) => { if (id === undefined) return; if (!kept.has(id)) kept.set(id, new Set()); kept.get(id).add(why); };
for (const f of files) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8'); const short = path.relative('Temp', f).replace('.cjs', '');
  const years = /KINDS_ON|NEW_KINDS|lands-together/.test(text) || /lands-together/.test(f);
  // 'kind:n', 'kind n', ['kind', n]: a world named. (`['kind', n]` in a line that counts up to n is no name: `for (const [kind, n] of`, `most`.)
  for (const line of text.split('\n')) {
    const counts = /\[kind, (n|most|many)\]/.test(line);
    for (const m of line.matchAll(new RegExp(`['"\`](${KINDS})(?:[: ](\\d+)['"\`]|['"\`], ?(\\d+)(?=[\\]),]))`, 'g'))) {
      if (m[3] !== undefined && counts) continue; const n = +(m[2] ?? m[3]);
      add(plain[m[1]]?.[n], `${m[1]}:${n} ${short}`); if (years) add(aged[m[1]]?.[n], `${m[1]}:${n} (with the kinds of years) ${short}`);
    }
    if (/check-(terrain|land|round)|round-ground/.test(f)) for (const m of line.matchAll(/\bs\d+p\d+\b/g)) add(m[0], `by its own name ${short}`);
  }
}
const num = (id) => id.match(/\d+/g).map(Number); const ids = [...kept.keys()].sort((a, b) => num(a)[0] - num(b)[0] || num(a)[1] - num(b)[1]);
for (const id of ids) console.log(id.padEnd(7), [...kept.get(id)].slice(0, 4).join(' | '), kept.get(id).size > 4 ? `and ${kept.get(id).size - 4} more` : '');
console.log(ids.length, 'worlds named;', JSON.stringify(ids)); console.log('plain:', Object.fromEntries(Object.entries(plain).map(([k, v]) => [k, v.length])));
for (const s of [0, 3, 7, 14, 29]) console.log('system', s, all[s].bodies.filter((b) => b.moon === -1 && b.kind !== 'gas' && b.kind !== 'anomaly').map((b) => b.id).join(' '));
console.log('temperate 2, 3, 8:', plain.temperate[2], plain.temperate[3], plain.temperate[8]);
