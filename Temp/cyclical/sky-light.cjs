// check-cyclical-websky: the light claim measured after the turn round, where more of the sky is in view.
const fs = require('fs');
const f = 'Temp/check-cyclical-websky.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const from = s.indexOf('  const top = (p) =>');
const to = s.indexOf("  assert.ok(lit > 20, 'the ovals drawn: ' + lit);\n");
if (from < 0 || to < 0) throw new Error('not found');
s = s.slice(0, from) + s.slice(to + "  assert.ok(lit > 20, 'the ovals drawn: ' + lit);\n".length);
s = s.replace("  console.log('measured', checked, 'over 3 cells', big, 'cells over the galaxy', over, 'oval cells at light', lit);", "  console.log('measured', checked, 'over 3 cells', big, 'cells over the galaxy', over);");
const turn = 'for (let k = 0; k < 90; k += 1) run();\n';
if (s.split(turn).length !== 2) throw new Error('turn not once');
s = s.replace(turn, () => turn + `if (keep) {
  // Light 0.6, turned round where more of the sky is in view: each oval alone no brighter than half its web ink (its core aside),
  // and none over a cell of the galaxy's.
  const c = s.galaxy.camera;
  const outer = s.galaxy.outer.p;
  s.galaxy.outer.p = 0.5;
  const draw = (list) => { s.sky = list; const p = new Uint32Array(W * H); e.render(s, v, p, {}, env); return p; };
  const bare = draw([]);
  const whole = draw(keep);
  let over = 0;
  for (let i = 0; i < bare.length; i += 1) if (bare[i] !== 0 && whole[i] !== bare[i]) over += 1;
  assert.ok(over === 0, 'turned: none drawn over a cell of the galaxy\\'s: ' + over);
  const top = (p) => Math.max(p & 255, (p >> 8) & 255, (p >> 16) & 255);
  const placed = keep.map((g) => {
    const d = g.x * c.fx + g.y * c.fy + g.z * c.fz;
    if (d < 0.2) return null;
    const x = W / 2 + ((g.x * c.rx + g.y * c.ry + g.z * c.rz) / d) * c.focal, y = H / 2 - ((g.x * c.ux + g.y * c.uy + g.z * c.uz) / d) * c.focal;
    return x > 4 && x < W - 4 && y > 4 && y < H - 4 ? { g, x, y, long: (g.size * c.focal) / d } : null;
  }).filter(Boolean).sort((a, b) => b.long - a.long);
  let lit = 0;
  for (const { g, x: cx, y: cy, long } of placed.slice(0, 6)) {
    const one = draw([g]);
    const ink = top(S.webInkOf(s.cosmos, g.dot));
    for (let i = 0; i < one.length; i += 1) {
      if (one[i] === bare[i]) continue;
      const [x, y] = [i % W, Math.floor(i / W)];
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < Math.max(1.5, long * 0.25)) continue;
      lit += 1;
      assert.ok(top(one[i]) <= ink * 0.5 + 2, \`dot \${g.dot} at light 0.6: a cell \${top(one[i])} against its ink \${ink}\`);
    }
  }
  assert.ok(lit > 20, 'the ovals drawn: ' + lit + ' (' + placed.length + ' in view)');
  console.log('turned round:', placed.length, 'in view, longest', placed.slice(0, 4).map((p) => p.long.toFixed(1)).join(' '), 'oval cells measured', lit, 'over the galaxy', over);
  s.sky = keep;
  s.galaxy.outer.p = outer;
}
`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
