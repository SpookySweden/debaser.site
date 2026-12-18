// Claim 6: fated-hookup hands FATED the frame (`inFrameOf`) and the gear (check-cyclical-g1-fated proves fated-live reads them).
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-hooks.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("\nSR.gearStars(false);\nprocess.stdout.write(`check-cyclical-g1-hooks: ${passed} claims passed\\n`);",
`
/* ------------------------------------------------------------------ 6. FATED's sky */
// (fated-hookup's sky: \`frame\` is inFrameOf, \`geared\` the gear; check-cyclical-g1-fated proves fated-live reads them.)
{
  const FH = at('cyclical/fated-hookup.js');
  const read = (gear, ruled) => {
    const galaxy = visitAt(gear, K0, ruled ? 0 : 0.5, ruled ? 'system' : 'galaxy');
    if (!ruled) ST.attendTo(galaxy, -1);
    const sky = FH.fatedSky(galaxy);
    const k = (K0 + 1) % galaxy.systems.length;
    const sun = galaxy.systems[k];
    const p = { x: sun.x + 1.5, y: sun.y - 0.5, z: sun.z + 2 };
    const want = ST.inFrameOf(galaxy, p.x, p.y, p.z, k, { x: 0, y: 0, z: 0 });
    const got = { ...p };
    sky.frame?.(got, k);
    const mine = { ...p };
    sky.frame?.(mine, galaxy.ruler.of);
    return { gear, ruled, of: galaxy.ruler.of, geared: sky.geared?.() ?? null, moved: Math.hypot(want.x - p.x, want.y - p.y, want.z - p.z), off: Math.hypot(got.x - want.x, got.y - want.y, got.z - want.z), own: Math.hypot(mine.x - p.x, mine.y - p.y, mine.z - p.z) };
  };
  const f1 = read(true, true);
  const f2 = read(true, false);
  const f0 = read(false, true);
  say(\`fated sky: \${JSON.stringify([f1, f2, f0])}\`);
  ok(f1.geared === true && f2.geared === true && f0.geared === false, \`6. FATED's sky says the gear is on only with it on (\${f1.geared}, \${f2.geared}, \${f0.geared})\`);
  ok(f1.moved > 1 && f1.off < 1e-9 && f2.moved > 1 && f2.off < 1e-9, \`6. FATED's frame is inFrameOf: another system's point moved as the picture moves it, in a sun's ruler and in the galaxy's (\${f1.moved.toFixed(1)}, \${f2.moved.toFixed(1)} units; off by \${f1.off}, \${f2.off})\`);
  ok(f1.of === K0 && f1.own === 0, \`6. and a point of the ruler's own system stays as it is (\${f1.own})\`);
  ok(f0.moved === 0 && f0.off === 0, \`6. GEAR OFF: FATED's frame moves nothing (\${f0.off})\`);
}

SR.gearStars(false);
process.stdout.write(\`check-cyclical-g1-hooks: \${passed} claims passed\\n\`);`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
