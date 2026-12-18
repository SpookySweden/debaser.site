// Claim 1c: after the pick's road has arrived (the turn is kept from then on: `keptAt`), the picked sun stays where the gear off
// has it frame for frame, and a second pick then lays the same trail (the distance it measures is the galaxy's).
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-hooks.cjs');
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("  return { gear, ruled, took, j: to.k, where, followed, before, after, drift, shown: galaxy.visit.shown, of: galaxy.ruler.of };\n}",
`  // 1c. On to the end of the road, then twenty frames with the turn kept.
  for (let i = 0; i < 1200 && !(galaxy.visit.arrive >= 1 && galaxy.visit.off !== undefined && galaxy.visit.shown > 1.5); i += 1) step();
  const arrived = { arrive: galaxy.visit.arrive, shown: galaxy.visit.shown, of: galaxy.ruler.of, off: galaxy.visit.off !== undefined };
  const landed = [];
  for (let i = 0; i < 20; i += 1) {
    step();
    const c = cellOf(galaxy, sunOf(galaxy, to.k));
    landed.push([c.x, c.y]);
  }
  const now = Array.from({ length: shown }, (_, k) => ({ k, ...cellOf(galaxy, sunOf(galaxy, k)) }));
  const next = now.filter((c) => c.k !== to.k && c.depth > 1 && c.x > w * 0.2 && c.x < w * 0.8 && c.y > h * 0.2 && c.y < h * 0.8 && now.every((d) => d.k === c.k || d.depth <= 1 || Math.hypot(d.x - c.x, d.y - c.y) > 8));
  next.sort((a, b) => a.k - b.k);
  const second = next[0];
  let trail = null;
  if (second !== undefined) {
    R.roadIn(galaxy, gv(), { x: second.x, y: second.y }, 0);
    trail = { k: galaxy.visit.system, trail: (galaxy.visit.trail ?? []).map((t) => ({ ...t })) };
  }
  return { gear, ruled, took, j: to.k, where, followed, before, after, drift, shown: galaxy.visit.shown, of: galaxy.ruler.of, arrived, landed, second: second?.k ?? null, trail };
}`);
rep("const p0 = pick(false);\nconst p1 = pick(true);\nsay(`pick: off ${JSON.stringify(p0)}`);\nsay(`pick: on  ${JSON.stringify(p1)}`);",
`const p0 = pick(false);
const p1 = pick(true);
const brief = (p) => JSON.stringify({ ...p, landed: p.landed?.slice(0, 2), trail: p.trail });
say(\`pick: off \${brief(p0)}\`);
say(\`pick: on  \${brief(p1)}\`);`);
// The new claims go after claim 1's last.
rep("/** 1b. A press on the open disc",
`ok(p0.arrived?.arrive >= 1 && p1.arrived?.arrive >= 1 && p0.arrived.off && p1.arrived.off && p1.arrived.of === p1.j, \`1c. the road arrives at the picked sun, its turn kept, the gear on in its ruler (\${JSON.stringify(p0.arrived)} / \${JSON.stringify(p1.arrived)})\`);
{
  const worst = Math.max(...p0.landed.map((c, i) => Math.hypot(c[0] - p1.landed[i][0], c[1] - p1.landed[i][1])));
  ok(worst < 0.5, \`1c. ARRIVED: the picked sun is drawn where the gear off draws it, frame for frame, as the turn is kept (worst \${worst.toFixed(3)} cells)\`);
}
ok(p0.second !== null && p0.second === p1.second && p0.trail?.k === p0.second && p1.trail?.k === p1.second, \`1c. a second sun to press, the same both ways (\${p0.second} / \${p1.second})\`);
ok(p0.trail.trail.length > 0 && p0.trail.trail.length === p1.trail.trail.length && p0.trail.trail.every((t, i) => { const u = p1.trail.trail[i]; return Math.hypot(t.x - u.x, t.y - u.y) < 0.05 && Math.abs(t.away / u.away - 1) < 0.01; }), \`1c. THE SECOND PICK lays the gear off's trail: how far it was is the galaxy's (off \${JSON.stringify(p0.trail.trail)}, on \${JSON.stringify(p1.trail.trail)})\`);

/** 1b. A press on the open disc`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
