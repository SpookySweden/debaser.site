// check-cyclical-crowd-hookup gains 11b: the heart pulls as much as it is grown (STARFIELD's C8 ask, 2026-12-12).
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-crowd-hookup.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const at = '// 12. What it leans on is there.';
if (s.split(at).length !== 2) throw new Error('anchor');
s = s.replace(at, `// 11b. C8 (STARFIELD, 2026-12-12): the heart pulls as much as it is grown (the phase layer's \`heart\`): none before it is born.
{
  const full = visit(values({ crowd: 0 }), { frames: 20 });
  const m = HEARTS.heartsOf(full.galaxy)[0].m;
  // Through the dive: a galaxy whose phase says heart 0 keeps a heart that pulls nothing, and a body beside it stays put.
  const unborn = visit({ ...values({ crowd: 0 }), heart: 0 }, { frames: 20 });
  const kept = HEARTS.heartsOf(unborn.galaxy);
  ok(kept.length === 1 && kept[0].m === 0, \`11b: heart 0, no pull (\${kept[0]?.m})\`);
  const hole = unborn.galaxy.holes.find((h) => h.giant === true);
  const body = PW.addFree(unborn.galaxy.sb, PW.PLANET, { x: hole.x + hole.r * 4, y: hole.y, z: hole.z }, { x: 0, y: 0, z: 0 }, 0.06, 0.3, 0.5, 0);
  unborn.step(30);
  const d = Math.hypot(body.x - hole.x, body.y - hole.y, body.z - hole.z);
  ok(Math.abs(d - hole.r * 4) < 0.01, \`11b: and a body beside it does not fall (\${d.toFixed(3)} of \${(hole.r * 4).toFixed(3)})\`);
  const half = visit({ ...values({ crowd: 0 }), heart: 0.5 }, { frames: 20 });
  ok(Math.abs(HEARTS.heartsOf(half.galaxy)[0].m / m - 0.5) < 1e-9, \`11b: heart 0.5, half the pull (\${HEARTS.heartsOf(half.galaxy)[0].m} of \${m})\`);
}

${at}`);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
