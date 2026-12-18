// scratch (TRUE BODIES G2): check-omega-true-bodies.cjs gains the FRAME claims and plants (stretch.ts's system-own ruler) and sunNow.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'check-omega-true-bodies.cjs');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 80)); s = s.replace(a, b); };
swap("const { seen, sizeSeen } = ST;", "const { seen, sizeSeen, sunNow } = ST;");
swap("// ---- 2. MOONS ----", `// ---- 1b. THE SYSTEM'S OWN RULER (G2: the frame, where bodies keep today's sizes) ----
claim('FRAME: in the system\\'s own ruler the orbit is widened by SUN and nothing divides by it: the sun is 0.53 degrees from 4.13 radii, sizes untouched', () => {
  const R = SUN_AT.radius;
  const kf = { STARS: 1, SUN: K.SUN, MOONS: K.MOONS, FRAME: true };
  for (const ratio of [3.3, 3.8, 4.13, 4.5, 6]) {
    const world = placed(V(ratio * R), V(), NO_HANG, kf);
    near(gap(world, SUN_AT), ratio * R * K.SUN, 1e-9, \`the world \${ratio} radii out is drawn \${K.SUN} times as far, undivided\`);
    rel(angleOf(sizeSeen(R, kf), gap(world, SUN_AT)), 2 * Math.atan(1 / (ratio * K.SUN)) * (180 / Math.PI), 0.01, \`the law at \${ratio} radii in the frame\`);
  }
  near(sizeSeen(R, kf), R, 0, 'a length in the frame is today\\'s');
  const one = placed(V(4.13 * R), V(), NO_HANG, { STARS: 1, SUN: 1, MOONS: 1 });
  near(gap(one, SUN_AT), 4.13 * R, 1e-12, 'with SUN 1 nothing moves');
  const at413 = angleOf(R, gap(placed(V(4.13 * R), V(), NO_HANG, kf), SUN_AT));
  near(at413, 0.534, 0.053, \`the sun's angle from 4.13 radii in the frame \${at413.toFixed(3)} deg\`);
});
claim('FRAME: sunNow is the true SUN while the STARS gear is on, else RATIOS.SUN as it is (gear off: 1, no picture moves)', () => {
  const R0 = ST.RATIOS;
  const was = [R0.STARS, R0.SUN];
  try {
    R0.STARS = 1; R0.SUN = 1;
    assert.equal(sunNow(), 1, 'gear off, SUN 1: 1');
    R0.SUN = 7;
    assert.equal(sunNow(), 7, 'gear off keeps what RATIOS.SUN says');
    R0.STARS = 211; R0.SUN = 1;
    assert.equal(sunNow(), ST.SUN_TRUE, 'gear on: the true SUN');
    assert.equal(ST.SUN_TRUE, 52);
  } finally { [R0.STARS, R0.SUN] = was; }
});

// ---- 2. MOONS ----`);
swap("    { name: 'rings-widened',", "    { name: 'frame-divided-by-sun-anyway', file: 'stretch', from: 'const shrink = k.FRAME === true ? k.STARS : k.STARS * k.SUN;', to: 'const shrink = k.STARS * k.SUN;', expect: /FRAME: in the system's own ruler/, what: 'the frame flag ignored: the system drawn divided by SUN (the orbit stays as today)' },\n    { name: 'sun-now-always-on', file: 'stretch', from: 'export const sunNow = (): number => (RATIOS.STARS > 1 ? Math.max(RATIOS.SUN, SUN_TRUE) : RATIOS.SUN);', to: 'export const sunNow = (): number => Math.max(RATIOS.SUN, SUN_TRUE);', expect: /FRAME: sunNow/, what: 'the true SUN on with the gear off' },\n    { name: 'rings-widened',");
fs.writeFileSync(file, s);
