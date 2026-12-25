/* OFF, EVERY PICTURE IS WHAT IT WAS: one long visit (rolls, stops, a click, keys, a drag, W, ESC, into three galaxies and out, two windows, motion off, INTO THE ROPE on and off), each picture's sum.
   node wheel-same.cjs --write /tmp/a.txt          in this tree, or the same file laid in another commit's; then --against the other's list. --scene small: one of the four. --toward: the switch on (must differ: the proof that this can see it). */
'use strict';
const fs = require('node:fs'), crypto = require('node:crypto'), { page, opt } = require('../INTO-THE-ROPE/page.cjs');
(async () => { const out = []; const say = (p, what) => out.push(`${what} ${crypto.createHash('sha1').update(new Uint8Array(p.px.buffer)).digest('hex').slice(0, 16)}`);
  for (const [name, o] of [['small', { w: 240, h: 135, on: false }], ['wide', { w: 384, h: 180, on: false, minute: 34 }], ['still', { w: 240, h: 135, on: false, still: true }], ['web', { w: 240, h: 135, on: true }]].filter(([name]) => opt('scene', 'small wide still web').includes(name))) {
    const p = await page({ n: 480, minute: 27, ...o }), { S = p.lib('sim.ts') } = p, { cycle, rails } = p.state.cosmos;
    if (process.argv.includes('--toward')) { p.act('toward-on'); for (let k = 0; k < 4; k += 1) await new Promise((go) => setTimeout(go, 0)); }
    const near = [...Array(cycle.matter.n).keys()].filter((i) => rails.matterIn[i] !== 1 && cycle.ignite[i] < rails.t - 0.03 && cycle.swallow[i] > rails.t + 0.06).sort((a, b) => Math.hypot(rails.matterX[a] - 1, rails.matterY[a] - 0.5) - Math.hypot(rails.matterX[b] - 1, rails.matterY[b] - 0.5));
    const each = (k, what) => { p.act(k); for (let n = 0; n < 3; n += 1) { p.tick(6); say(p, `${name} ${what} ${n}`); } };
    p.tick(3); if (o.on) for (let k = 0; k < 4000 && p.pane().underWaits(); k += 20) p.tick(20, true); say(p, `${name} first`);
    for (const dot of (o.on ? [near[3]] : [near[3], near[40]])) { const [x, y] = [p.w * 0.45, p.h * 0.55]; Object.assign(p.state.cosmos.root, { cam: S.camForDot(p.state.cosmos, dot, 4, x, y, p.env), aim: null }); p.state.cosmos.root.camTo = { ...p.state.cosmos.root.cam }; p.env.pointer = { x, y, down: false };
      for (let r = 0; r < 24; r += 1) each('wheel-in', `${dot} in ${r}`); for (let r = 0; r < 20; r += 1) each('wheel-out', `${dot} out ${r}`); }
    for (const [k, m] of [['zoom-in', 14], ['zoom-out', 3], ['left', 2], ['up', 1], ['wide', 3]]) for (let r = 0; r < m; r += 1) each(k, `${k} ${r}`);
    if (o.still !== true) { p.env.pointer = { x: 90, y: 60, down: true }; p.V.press?.(p.state, 90, 60, p.values, p.env); p.tick(3); p.env.pointer = { x: 110, y: 70, down: true }; p.tick(5); say(p, `${name} drag`); p.env.pointer = { x: 110, y: 70, down: false }; p.tick(30); say(p, `${name} let go`); }
  }
  if (opt('write', '') !== '') fs.writeFileSync(opt('write'), out.join('\n')); const other = opt('against', ''); if (other === '') return; const was = fs.readFileSync(other, 'utf8').split('\n').filter((l) => opt('scene', 'small wide still web').includes(l.split(' ')[0])), bad = out.filter((l, i) => l !== was[i]); console.log(`${out.length} pictures, ${bad.length + Math.abs(was.length - out.length)} not the same${bad.length ? `; the first: ${bad[0]}` : ''}`); process.exit(bad.length ? 1 : 0); })();
