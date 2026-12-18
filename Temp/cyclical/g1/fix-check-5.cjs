// Claim 1d: with a trail laid (the second pick), the road on to the second sun keeps it where the gear off has it frame for frame
// (the turn's off reads the trail by how far the camera is, in the galaxy's numbers), and a third pick lays the same trail.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-hooks.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("    trail = { k: galaxy.visit.system, trail: (galaxy.visit.trail ?? []).map((t) => ({ ...t })) };\n  }\n",
`    trail = { k: galaxy.visit.system, trail: (galaxy.visit.trail ?? []).map((t) => ({ ...t })) };
  }
  // 1d. The road on to the second sun with the trail laid, then a third pick.
  const onward = [];
  let third = null;
  let trail3 = null;
  if (second !== undefined) {
    for (let i = 0; i < 90; i += 1) {
      step();
      const c = cellOf(galaxy, sunOf(galaxy, second.k));
      onward.push([c.x, c.y]);
    }
    const then = Array.from({ length: shown }, (_, k) => ({ k, ...cellOf(galaxy, sunOf(galaxy, k)) }));
    const more = then.filter((c) => c.k !== to.k && c.k !== second.k && c.depth > 1 && c.x > w * 0.2 && c.x < w * 0.8 && c.y > h * 0.2 && c.y < h * 0.8 && then.every((d) => d.k === c.k || d.depth <= 1 || Math.hypot(d.x - c.x, d.y - c.y) > 8));
    more.sort((a, b) => a.k - b.k);
    if (more[0] !== undefined) {
      third = more[0].k;
      R.roadIn(galaxy, gv(), { x: more[0].x, y: more[0].y }, 0);
      trail3 = { k: galaxy.visit.system, arrive: galaxy.visit.arrive, trail: (galaxy.visit.trail ?? []).map((t) => ({ ...t })) };
    }
  }
`);
rep("  return { gear, ruled, took, j: to.k, where, followed, before, after, drift, shown: galaxy.visit.shown, of: galaxy.ruler.of, arrived, landed, second: second?.k ?? null, trail };",
  "  return { gear, ruled, took, j: to.k, where, followed, before, after, drift, shown: galaxy.visit.shown, of: galaxy.ruler.of, arrived, landed, second: second?.k ?? null, trail, onward, third, trail3 };");
rep("const brief = (p) => JSON.stringify({ ...p, landed: p.landed?.slice(0, 2), trail: p.trail });",
  "const brief = (p) => JSON.stringify({ ...p, landed: p.landed?.slice(0, 2), onward: [p.onward?.[0], p.onward?.[30], p.onward?.[89]] });");
rep("\n/** 1b. A press on the open disc",
`{
  const worst = Math.max(...p0.onward.map((c, i) => Math.hypot(c[0] - p1.onward[i][0], c[1] - p1.onward[i][1])));
  ok(p0.onward.length === 90 && worst < 0.5, \`1d. ON TO THE SECOND SUN with the trail laid, it is drawn where the gear off draws it, frame for frame (worst \${worst.toFixed(3)} cells)\`);
}
ok(p0.third !== null && p0.third === p1.third && p0.trail3?.k === p0.third && p1.trail3?.k === p1.third && p0.trail3.trail.length >= 2, \`1d. a third sun to press, the same both ways, two marks on its trail (\${p0.third} / \${p1.third}, \${p0.trail3?.trail.length})\`);
ok(p0.trail3.trail.length === p1.trail3.trail.length && p0.trail3.trail.every((t, i) => { const u = p1.trail3.trail[i]; return Math.hypot(t.x - u.x, t.y - u.y) < 0.05 && Math.abs(t.away / u.away - 1) < 0.01; }), \`1d. THE THIRD PICK lays the gear off's trail, the marks before it kept by how far the camera was in the galaxy (off \${JSON.stringify(p0.trail3.trail)}, on \${JSON.stringify(p1.trail3.trail)})\`);

/** 1b. A press on the open disc`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
