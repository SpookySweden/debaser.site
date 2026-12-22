// Claim 12 as coordinator-1218 asked (12-19, three points, each with a plant): (1) let go of without a jump; (2) only the one
// galaxy is followed, the rest keep their own motion; (3) two still minutes on it, the spread on and off.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const open = (file) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  return { s: raw.replace(/\r\n/g, '\n'), save: (s) => fs.writeFileSync(f, raw.includes('\r\n') ? s.replace(/\n/g, '\r\n') : s) };
};
const once = (s, a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  return s.replace(a, () => b);
};
const c = open('Temp/check-cyclical-spread.cjs');
const from = c.s.indexOf('// 12. HELD WHILE IT STRETCHES');
const end = c.s.indexOf("console.log('SPREAD: all claims held');");
if (from < 0 || end < from) throw new Error('claim 12 not found');
const body = `// 12. HELD WHILE IT STRETCHES: at minute 18, a galaxy put under a pointer far off the middle, rolled on once (the aim) and the
// pointer kept there. (3) The clock goes on two minutes, two seconds a step, and it stays within a cell and a half of the pointer,
// with the spread on and off. (Unfollowed, its own motion took it 33 cells off: the dive meter's FOLLOW.) (2) Only the camera
// follows: every galaxy is where it is in a universe nobody follows, and the others on the screen drift past. (1) Let go of, by
// the pointer moved off or gone, a drag, an arrow or rolled all the way out, the view goes on from where it is: no jump; and the
// galaxy slides on its own again.
for (const on of [true, false])
  withSpread(on, () => {
    const LEN = 60 * 60_000;
    const [w, h] = [320, 180];
    const FROM = C.CYCLE_EPOCH + 24 * LEN + Math.round((18 / 60) * LEN);
    const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
    const P = { x: Math.round(w * 0.15), y: Math.round(h * 0.2) };
    const R = require(OUT + '/cyclical/rails.js');
    const e = O.omegaEngine;
    // Rolled on galaxy \`dot\`, then two minutes with the pointer still.
    const scene = (aimed) => {
      const u = { T: FROM };
      S.CYCLICAL_CLOCK.now = () => u.T;
      u.env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
      u.s = e.init(u.env, v);
      u.step = (ms) => {
        u.T += ms;
        e.step(u.s, v, u.env);
      };
      u.step(0);
      const cosmos = (u.cosmos = u.s.cosmos);
      u.dot = 5000;
      while (cosmos.rails.matterIn[u.dot] === 1) u.dot += 1;
      const cam = S.camForDot(cosmos, u.dot, 4, P.x, P.y, u.env);
      cosmos.root.cam = { ...cam };
      cosmos.root.camTo = { ...cam };
      u.env.pointer = { x: P.x, y: P.y, down: false };
      e.action(u.s, 'wheel-in', v, u.env);
      for (let n = 0; n < 60; n += 1) u.step(1000 / 60);
      if (!aimed) cosmos.root.aim = null;
      u.at = (i) => S.dotAt(cosmos, i, u.env);
      const shown = [];
      for (let i = 0; i < cosmos.cycle.matter.n; i += 1) {
        const p = u.at(i);
        if (i !== u.dot && cosmos.rails.matterIn[i] !== 1 && p.x >= 0 && p.x < w && p.y >= 0 && p.y < h) shown.push([i, p]);
      }
      const k0 = Y.spreadAt(cosmos.rails.f);
      u.worst = 0;
      for (let n = 0; n < 60; n += 1) {
        u.step(2000);
        const p = u.at(u.dot);
        u.worst = Math.max(u.worst, Math.hypot(p.x - P.x, p.y - P.y));
      }
      u.k = [k0, Y.spreadAt(cosmos.rails.f)];
      u.drift = shown.map(([i, p]) => Math.hypot(u.at(i).x - p.x, u.at(i).y - p.y)).sort((a, b) => a - b);
      return u;
    };
    const tag = on ? 'spread on' : 'spread off';
    const held = scene(true);
    assert.ok(held.s.rung === 'cosmos' && held.cosmos.root.aim?.dot === held.dot && (!on || held.k[1] / held.k[0] > 1.03), \`\${tag}: two minutes on the web, rolled on galaxy \${held.dot} (\${held.s.rung}, \${held.cosmos.root.aim?.dot}, k \${held.k})\`);
    assert.ok(held.worst <= 1.5, \`THREE, \${tag}: the galaxy rolled on stays under the pointer (at most \${held.worst.toFixed(2)} cells off)\`);
    // (2) The same two minutes followed by nobody.
    const free = scene(false);
    assert.ok(free.worst > 5, \`\${tag}: followed by nobody it slides (\${free.worst.toFixed(2)} cells)\`);
    let apart = 0;
    for (let i = 0; i < free.cosmos.cycle.matter.n; i += 1) if (held.cosmos.rails.matterX[i] !== free.cosmos.rails.matterX[i] || held.cosmos.rails.matterY[i] !== free.cosmos.rails.matterY[i]) apart += 1;
    const mid = held.drift[held.drift.length >> 1];
    assert.ok(apart === 0 && held.drift.length >= 5 && mid > 2, \`TWO, \${tag}: only the one galaxy is followed, the others keep their own motion (\${apart} of them elsewhere than unfollowed; \${held.drift.length} on the screen drift \${mid?.toFixed(2)} cells at the median)\`);
    // (1) Let go of. The view's own move, in cells, of the place under the pointer from one frame to the next.
    const releases = {
      'the pointer moved off': { go: (u) => (u.env.pointer = { x: P.x + 12, y: P.y, down: false }), net: 0 },
      'the pointer gone': { go: (u) => (u.env.pointer = null), net: 0 },
      'a drag': {
        go: (u) => {
          S.pressCyclical(u.cosmos, P.x, P.y, v, u.env);
          u.env.pointer = { x: P.x, y: P.y, down: true };
          u.step(1000 / 60);
          u.env.pointer = { x: P.x + 8, y: P.y, down: true };
        },
        net: 8,
      },
      'an arrow': { go: (u) => e.action(u.s, 'right', v, u.env), net: w * 0.1 },
    };
    const slid = [];
    for (const [what, { go, net }] of Object.entries(releases)) {
      const u = scene(true);
      const { root } = u.cosmos;
      const cells = (a, b) => {
        const s = Math.max(w / R.W, h / R.H) * S.dotZoom(u.cosmos, u.dot) * Y.spreadAt(u.cosmos.rails.f);
        const wrap = (d, size) => d - size * Math.round(d / size);
        return Math.hypot(wrap(b.x - a.x, R.W), wrap(b.y - a.y, R.H)) * s;
      };
      const first = { ...root.cam };
      let was = first;
      let most = 0;
      go(u);
      for (let n = 0; n < 90; n += 1) {
        u.step(1000 / 60);
        most = Math.max(most, cells(was, root.cam));
        was = { ...root.cam };
      }
      const moved = cells(first, was);
      assert.ok(most <= net + 0.05 && Math.abs(moved - net) <= 0.5, \`ONE, \${tag}: \${what} lets go without a jump (the view moved \${moved.toFixed(2)} cells for \${net} asked, \${most.toFixed(2)} at most in a frame)\`);
      const a = u.at(u.dot);
      for (let n = 0; n < 30; n += 1) u.step(2000);
      const b = u.at(u.dot);
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      assert.ok(far > 2, \`\${tag}: \${what} lets go of it (it slid \${far.toFixed(2)} cells in a minute)\`);
      slid.push(far.toFixed(1));
    }
    {
      // Rolled all the way out: home, each frame nearer it than the last once let go, and it stays there.
      const u = scene(true);
      const { root } = u.cosmos;
      const home = () => Math.hypot(root.cam.x - S.HOME_CAM.x, root.cam.y - S.HOME_CAM.y);
      let back = 0;
      let last = null;
      for (let n = 0; n < 400; n += 1) {
        if (n % 4 === 0 && n < 120) e.action(u.s, 'wheel-out', v, u.env);
        u.step(1000 / 60);
        const now = home();
        if (last !== null && root.aim?.follow !== true) back = Math.max(back, now - last);
        last = root.aim?.follow === true ? null : now;
      }
      const there = { ...root.cam };
      for (let n = 0; n < 30; n += 1) u.step(2000);
      assert.ok(home() < 1e-9 && there.x === root.cam.x && there.y === root.cam.y && back < 1e-9, \`ONE, \${tag}: rolled all the way out it goes home without a jump back, and stays (\${home()} off, \${back} back)\`);
    }
    console.log(\`12. \${tag}: galaxy \${held.dot} at most \${held.worst.toFixed(2)} cells off a still pointer in two minutes (\${free.worst.toFixed(2)} unfollowed); \${held.drift.length} others drift \${mid.toFixed(2)} at the median; let go of without a jump, it slides \${slid.join(', ')} cells in a minute\`);
  });

`;
let s = c.s.slice(0, from) + body + c.s.slice(end);
s = once(s, "it stays under the pointer for two minutes (it moves on its thread, drawn k times longer); an\n *      arrow key, a drag or the pointer moved off lets go of it.", "it stays under the pointer for two minutes, the spread on and off (it moves on its thread, drawn k times\n *      longer); the others drift on; the pointer moved off or gone, a drag, an arrow or rolling all the way out lets go, with no jump.");
c.save(s);
const m = open('Temp/cyclical/mutate-spread.cjs');
m.save(once(m.s, "  'the follow keeps on with the pointer moved off':", `  'let go of, the follow jumps back to the unfollowed place': ['backdrops/cyclical/sim.ts', \`    aim.follow = false;
    return null;
  }
  const sent = dotAt(state, aim.dot, env, root.camTo);\`, \`    const from = (aim as { from?: Cam }).from;
    if (aim.follow === true && from) root.cam = { ...from };
    aim.follow = false;
    return null;
  }
  (aim as { from?: Cam }).from ??= { ...root.cam };
  const sent = dotAt(state, aim.dot, env, root.camTo);\`],
  'the follow freezes every galaxy': ['backdrops/cyclical/sim.ts', '    if (was !== null) follow(state, was);\\n', '    if (was !== null) {\\n      state.rails.matterX.fill(was.x);\\n      state.rails.matterY.fill(was.y);\\n      follow(state, was);\\n    }\\n'],
  'the follow keeps on with the pointer moved off':`));
console.log('ok');
