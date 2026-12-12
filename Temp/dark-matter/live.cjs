const { sky, blow, png, R, S } = require('./kit.cjs');
const dir = process.argv[2];
(async () => {
  for (const [name, f, cam] of [['wide', 0.4, null], ['mid', 0.4, { x: 0.42, y: 0.24, z: 6 }], ['close', 0.4, { x: 0.42, y: 0.24, z: 20 }], ['o0', 0.0005, null], ['o1', 0.02, null], ['o2', 0.05, null], ['e1', 0.97, null]]) {
    const s = sky({ f, cam });
    s.draw();
    s.move(33);
    s.draw();
    await png(blow(s.pixels, 640, 0, 0, 640, 360, 2), `${dir}/live-${name}.png`);
    if (name === 'wide') {
      const c = s.state.cycle;
      console.log('holes', c.holes.length, 'old', R.oldHolesOf(c.n, c.spread, c.holes).length, 'inherited', c.holes.filter((h) => h.inherited).length);
    }
  }
})();
