/* eslint-disable */
// THE BALL DOWN TO THE GROUND AND BACK, picture by picture: the same ride before (above) and now (below), the wheel as it is live (EVEN WHEEL), a bar at the page's foot. No browser.
//   node Temp/orbit-to-ground/strip.cjs <universe> <folder> [the commit before, 3cdc75f6e] [rolls a second, 2]      Two sheets: in and out, the pictures round the hand-over, each with a line through its own middle row.
const fs = require('node:fs'), sharp = require('sharp'), { open } = require('./lib.cjs'), [n, to, was = '3cdc75f6e', per = '2'] = process.argv.slice(2), E = require('./worlds.json').worlds[n], W = 480, H = 270, MANY = 12;
fs.mkdirSync(to, { recursive: true });
function ride(o) {
  const X = open({ n: +n, f: (E.shines[0] + E.shines[1]) / 2, wheel: true, w: W, h: H, ...o }), legs = [];
  X.galaxy(E.galaxy); X.go(E.system, E.planet); X.arrive(); X.step(60);
  for (const act of ['wheel-in', 'wheel-out']) {
    const every = Math.round(60 / +per), all = []; let handed = -1, before = X.ball();
    for (let k = 0; k < 1500; k += 1) { if (k % every === 0) X.act(act); X.step(); const b = X.ball(), near = b.away > 2 && b.away < 3.4; if (before.ground !== b.ground) handed = all.length; if (near || all.length > 0) all.push({ ...b, px: near || (handed >= 0 && all.length - handed < 40) ? X.draw() : null }); before = b; if (act === 'wheel-in' ? b.away < 1.6 && b.ground : b.away > 4.5) break; }
    X.step(150); legs.push({ all, handed }); }
  return legs;
}
const old = ride({ was, spoil: [['starfieldplus/draw-bodies.ts', 'away: terraHere ? away : stands,', 'away,']] }), now = ride({});
(async () => { for (const [leg, name] of ['in', 'out'].entries()) {
  const parts = [], line = Buffer.from(`<svg width="${W}" height="${H}"><path d="M0 120H${W}M0 135H${W}" stroke="#fff" stroke-opacity=".35"/></svg>`);
  for (const [row, r] of [old[leg], now[leg]].entries()) {
    // (Three before the hand-over close together, the picture before it, it, and what follows.)
    const at = [-30, -20, -12, -6, -2, -1, 0, 1, 4, 10, 20, 32].slice(0, MANY).map((d) => r.all[r.handed + d]);
    console.log(`${n} ${name}, ${row === 0 ? 'before' : 'now   '}: the ball's middle, row (radii off): ${at.map((q) => (q ? `${q.y.toFixed(1)} (${q.away.toFixed(2)}${q.ground ? ' G' : ''})` : '-')).join('  ')}`);
    for (const [k, q] of at.entries()) if (q?.px) parts.push({ input: await sharp(Buffer.from(q.px.buffer), { raw: { width: W, height: H, channels: 4 } }).removeAlpha().composite([{ input: line }]).png().toBuffer(), left: (k % 6) * (W + 4), top: (row * 2 + Math.floor(k / 6)) * (H + 4) }); }
  await sharp({ create: { width: 6 * (W + 4), height: 4 * (H + 4), channels: 3, background: '#777' } }).composite(parts).png().toFile(`${to}/strip-${n}-${name}.png`);
} process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
