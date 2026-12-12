// Adds DIVE part 4's other claims to check-cyclical-websky: size and tilt the web's own, the budget, light 0.6, none over the galaxy.
const fs = require('fs');
const f = 'Temp/check-cyclical-websky.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const a = "  console.log('the galaxy itself on the web at', gd.x.toFixed(0), gd.y.toFixed(0));\n}\n";
if (s.split(a).length !== 2) throw new Error('not once');
s = s.replace(a, () => a + `if (keep) {
  // (1, the rest) Each on screen as long, as flat and as tilted as the web drew it (within 15% and 10 degrees), unless the
  // budget made it smaller.
  const c = s.galaxy.camera;
  const longs = keep.map((g) => (g.size * c.focal) / Math.max(0.05, g.x * c.fx + g.y * c.fy + g.z * c.fz));
  let checked = 0;
  keep.forEach((g, k) => {
    const depth = g.x * c.fx + g.y * c.fy + g.z * c.fz;
    if (depth < 0.2) return;
    const web = S.dotAt(s.cosmos, g.dot, env, webCam);
    if (web.x < 0 || web.x >= W || web.y < 0 || web.y >= H) return;
    const own = S.webOvalOf(s.cosmos, g.dot, S.dotZoom(s.cosmos, g.dot, webCam));
    const half = Math.max(0.6, own.half);
    const budgeted = half > 3 && longs[k] < half * 0.85 && Math.abs(longs[k] - 3) < 0.45;
    if (!budgeted) assert.ok(Math.abs(longs[k] - half) <= half * 0.15, \`dot \${g.dot} as long as the web drew it: \${longs[k].toFixed(2)} and \${half.toFixed(2)}\`);
    assert.ok(Math.abs(g.flat - own.flat) <= 0.05, \`dot \${g.dot} as flat: \${g.flat.toFixed(2)} and \${own.flat.toFixed(2)}\`);
    const turn = Math.abs(((g.lean - own.lean + Math.PI * 1.5) % Math.PI) - Math.PI / 2);
    assert.ok(own.flat > 0.95 || turn <= (10 * Math.PI) / 180, \`dot \${g.dot} tilted as the web drew it: \${((turn * 180) / Math.PI).toFixed(1)} degrees\`);
    checked += 1;
  });
  assert.ok(checked >= 3, 'some measured: ' + checked);
  // (4) The budget: ovals over 3 cells at the hand-over, 24 at most.
  const big = longs.filter((l, k) => l > 3.05 && keep[k].x * c.fx + keep[k].y * c.fy + keep[k].z * c.fz >= 0.2).length;
  assert.ok(big <= 24, 'ovals over 3 cells: ' + big);
  // (3) None drawn over a cell of the galaxy's, and light 0.6: each oval, alone, no brighter than half its web ink (its core
  // cell aside), seen from just outside where the sky is whole.
  const outer = s.galaxy.outer.p;
  s.galaxy.outer.p = 0.5;
  const draw = (list) => { s.sky = list; const p = new Uint32Array(W * H); e.render(s, v, p, {}, env); return p; };
  const bare = draw([]);
  const whole = draw(keep);
  let over = 0;
  for (let i = 0; i < bare.length; i += 1) if (bare[i] !== 0 && whole[i] !== bare[i]) over += 1;
  assert.ok(over === 0, 'none drawn over a cell of the galaxy\\'s: ' + over);
  const top = (p) => Math.max(p & 255, (p >> 8) & 255, (p >> 16) & 255);
  let lit = 0;
  for (const k of longs.map((l, k) => k).sort((x, y) => longs[y] - longs[x]).slice(0, 6)) {
    const g = keep[k];
    const one = draw([g]);
    const depth = g.x * c.fx + g.y * c.fy + g.z * c.fz;
    const [cx, cy] = [W / 2 + ((g.x * c.rx + g.y * c.ry + g.z * c.rz) / depth) * c.focal, H / 2 - ((g.x * c.ux + g.y * c.uy + g.z * c.uz) / depth) * c.focal];
    const ink = top(S.webInkOf(s.cosmos, g.dot));
    for (let i = 0; i < one.length; i += 1) {
      if (one[i] === bare[i]) continue;
      const [x, y] = [i % W, Math.floor(i / W)];
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < Math.max(1.5, longs[k] * 0.25)) continue;
      lit += 1;
      assert.ok(top(one[i]) <= ink * 0.5 + 2, \`dot \${g.dot} at light 0.6: a cell \${top(one[i])} against its ink \${ink}\`);
    }
  }
  assert.ok(lit > 20, 'the ovals drawn: ' + lit);
  s.sky = keep;
  s.galaxy.outer.p = outer;
  console.log('measured', checked, 'over 3 cells', big, 'cells over the galaxy', over, 'oval cells at light', lit);
}
`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
