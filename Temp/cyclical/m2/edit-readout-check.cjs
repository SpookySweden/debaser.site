// check-cyclical-readout: M2's words (NEAREST SUN; crowded / quiet / neither by `lonely`), and quiet.ts at a loner and in a cluster.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-readout.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const pairs = [
  ["'26,000 LY FROM THE HEART · NEXT SUN 6,900 LY'],", "'26,000 LY FROM THE HEART · NEAREST SUN 6,900 LY'],\n    // SCALE-STRETCH M2 (§9 QUIET): crowded, quiet and between, by the visited sun's `lonely`.\n    [{ scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 900, lonely: 0.1, 'near3-ly': 4_000 }, '26,000 LY FROM THE HEART · NEAREST SUN 900 LY · 3 SUNS WITHIN 4,000 LY'],\n    [{ scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 14_000, lonely: 0.9, 'near3-ly': 30_000 }, '26,000 LY FROM THE HEART · NEAREST SUN 14,000 LY · NOTHING WITHIN 14,000 LY'],\n    [{ scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 6_900, lonely: 0.5, 'near3-ly': 12_000 }, '26,000 LY FROM THE HEART · NEAREST SUN 6,900 LY'],"],
  ["'9,000 LY FROM THE MIDDLE · NEXT SUN 6,900 LY'],", "'9,000 LY FROM THE MIDDLE · NEAREST SUN 6,900 LY'],"],
  ["  assert.equal(O.whereLine([]), null, 'no readings: no line');", `  assert.equal(O.whereLine([]), null, 'no readings: no line');
  // M2: quiet.ts reads the layout's own measure for the sun visited, not another's: a cluster member and a loner in one galaxy.
  {
    const Q = require(path.join(OUT, 'lib/backdrops/cyclical/quiet.js'));
    const cluster = [[0, 0, 0], [5, 0, 0], [0, 6, 0], [0, 0, 7], [4, 4, 0]].map(([x, y, z]) => ({ x, y, z }));
    const systems = [...cluster, { x: 3000, y: 0, z: 0 }];
    const member = Q.quietReadings(systems, { system: 0 }, systems.length);
    const loner = Q.quietReadings(systems, { system: 5 }, systems.length);
    const value = (rs, id) => rs.find((r) => r.id === id)?.value;
    assert.equal(value(member, 'lonely'), 0, 'M2: a cluster member is crowded (lonely 0)');
    assert.equal(value(loner, 'lonely'), 1, 'M2: the loner 3,000 units out is quiet (lonely 1)');
    assert.ok(Math.abs(value(member, 'near3-ly') - 6 * 23) < 1e-9, \`M2: the member's third nearest in LY (\${value(member, 'near3-ly')})\`);
    assert.ok(/NOTHING WITHIN/.test(O.whereLine(m({ scale: 2, kind: 1, 'heart-ly': 5000, 'next-ly': 60_000, ...Object.fromEntries(loner.map((r) => [r.id, r.value])) }))), 'M2: the loner reads quiet');
    assert.ok(/3 SUNS WITHIN/.test(O.whereLine(m({ scale: 2, kind: 1, 'heart-ly': 5000, 'next-ly': 115, ...Object.fromEntries(member.map((r) => [r.id, r.value])) }))), 'M2: the member reads crowded');
    assert.deepEqual(Q.quietReadings(systems, { system: 0, heart: {} }, systems.length), [], 'M2: TO THE HEART has no quiet words');
    assert.deepEqual(Q.quietReadings(systems, null, systems.length), [], 'M2: no visit, no quiet words');
  }`],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('anchor ' + a.slice(0, 50));
  s = s.replace(a, b);
}
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
