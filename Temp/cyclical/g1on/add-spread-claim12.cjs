// check-cyclical-spread gains claim 12 (coordinator-1218, 12-19: "while the pointer stays on a galaxy, rolling toward it keeps
// that galaxy under the pointer within a cell or two, with the plant 'stretch about the middle' turning it red"), and
// mutate-spread that plant. Exact-once, CRLF kept.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: no fit: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('Temp/check-cyclical-spread.cjs', [
  [
    ' *  11. CARRIED, NOT LAID AFRESH (GL6c): on to k 3 past where the threads\' grid is an eighth off, no step moves most of them (the next goes in over the old).\n',
    ' *  11. CARRIED, NOT LAID AFRESH (GL6c): on to k 3 past where the threads\' grid is an eighth off, no step moves most of them (the next goes in over the old).\n *  12. HELD WHILE IT STRETCHES (12-19, the dive meter\'s FOLLOW): rolled on a galaxy far off the middle at minute 18 and the\n *      pointer kept there, two minutes of the spread growing keep that galaxy under the pointer (space stretches about it).\n',
  ],
  [
    "console.log('SPREAD: all claims held');",
    `// 12. HELD WHILE IT STRETCHES: at minute 18 (k about 2.2 and growing fastest), a galaxy put under a pointer far off the middle,
// rolled on once (the aim) and the pointer kept there; the clock then goes on two minutes, two seconds a step (k grows by about
// a twentieth, which about the middle would carry it some 6 cells), and the galaxy stays within a cell and a half of the
// pointer. (GL6b first stretched about the middle: the dive meter's FOLLOW saw it slide up to 30 cells off.)
{
  const LEN = 60 * 60_000;
  const [w, h] = [320, 180];
  let T = C.CYCLE_EPOCH + 24 * LEN + Math.round((18 / 60) * LEN);
  S.CYCLICAL_CLOCK.now = () => T;
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const P = { x: Math.round(w * 0.15), y: Math.round(h * 0.2) };
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const e = O.omegaEngine;
  const s = e.init(env, v);
  e.step(s, v, env);
  const cosmos = s.cosmos;
  let dot = -1;
  for (let i = 5000; i < cosmos.cycle.matter.n && dot < 0; i += 1) if (cosmos.rails.matterIn[i] !== 1) dot = i;
  const cam = S.camForDot(cosmos, dot, 4, P.x, P.y, env);
  cosmos.root.cam = { ...cam };
  cosmos.root.camTo = { ...cam };
  env.pointer = { x: P.x, y: P.y, down: false };
  e.action(s, 'wheel-in', v, env);
  for (let n = 0; n < 60; n += 1) {
    T += 1000 / 60;
    e.step(s, v, env);
  }
  assert.ok(cosmos.root.aim !== null && cosmos.root.aim.dot === dot, \`rolled on galaxy \${dot}, the aim holds it (\${JSON.stringify(cosmos.root.aim && cosmos.root.aim.dot)})\`);
  const k0 = Y.spreadAt(cosmos.rails.f);
  const start = S.dotAt(cosmos, dot, env);
  let worst = 0;
  for (let n = 0; n < 60 && s.rung === 'cosmos'; n += 1) {
    T += 2000;
    e.step(s, v, env);
    const p = S.dotAt(cosmos, dot, env);
    worst = Math.max(worst, Math.hypot(p.x - start.x, p.y - start.y));
  }
  const k1 = Y.spreadAt(cosmos.rails.f);
  assert.ok(s.rung === 'cosmos' && k1 / k0 > 1.03, \`two minutes on the web, the spread growing (\${k0} to \${k1}, \${s.rung})\`);
  assert.ok(worst <= 1.5, \`the galaxy rolled on stays under the pointer as space stretches (at most \${worst.toFixed(2)} cells off, k \${k0} to \${k1})\`);
  console.log(\`12. held while it stretches: galaxy \${dot} at most \${worst.toFixed(2)} cells off the pointer over two minutes, k \${k0} to \${k1}\`);
}

console.log('SPREAD: all claims held');`,
  ],
]);
edit('Temp/cyclical/mutate-spread.cjs', [
  [
    "  'GRAIN on as shipped':",
    "  'stretch about the middle (no hold for the galaxy rolled on)': ['backdrops/cyclical/sim.ts', '  const keep = 1 - was / now;', '  const keep = 0 * (1 - was / now);'],\n  'GRAIN on as shipped':",
  ],
]);
console.log('ok');
