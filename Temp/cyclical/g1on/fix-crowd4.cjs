// check-cyclical-crowd-hookup section 13 (G1 THE STAR GULF, gear on) and its two plants in mutate-crowd-hookup.cjs: with the gear
// off (as the site ships) neither of the gear-on fixes in hookup.ts shows, so the check turns the gear on for this one section.
const fs = require('fs');
const path = require('path');
const edit = (file, pairs) => {
  const raw = fs.readFileSync(file, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`no fit in ${path.basename(file)}: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s);
};
const TEMP = path.join(__dirname, '..', '..');
edit(path.join(TEMP, 'check-cyclical-crowd-hookup.cjs'), [
  [
    '// 12. What it leans on is there.\n',
    `// 13. G1 THE STAR GULF (gear on: each system drawn at today's size, STARS times as far apart; physics stays in today's space,
// SCALE-STRETCH 17.3 in starfieldplus/stretch.ts). The crowd's dots move with their sun, and a system is measured where the
// frame draws it. (2026-12-18, STARFIELD's gear-on probe: 95 cells of 819 dots, every dot thrown STARS times out as a point of
// the galaxy; and a system left 700 away kept its crowd, measured in the galaxy's numbers against the frame's camera.)
{
  const GEAR = load('starfieldplus/stretch.ts');
  GEAR.gearStars(true);
  try {
    const it = visit(values());
    ok(it.galaxy.ruler.of === it.k && it.galaxy.ruler.g > 1, \`13: with the gear on the visit is in its system's ruler (\${JSON.stringify(it.galaxy.ruler)})\`);
    const dots = it.galaxy.dots;
    let named = 0;
    for (let i = 0; dots !== null && i < dots.count; i += 1) if (dots.system?.[i] === it.k) named += 1;
    ok(dots !== null && dots.count > 0 && named === dots.count, \`13: every dot names its system (\${named} of \${dots?.count})\`);
    const full = it.draw().slice();
    const was = it.crowd.near;
    it.crowd.near = new Map();
    const bare = it.draw().slice();
    it.crowd.near = was;
    const drawn = differing(full, bare);
    ok(drawn > 250 && drawn <= it.crowd.shown, \`13: with the gear on they are drawn round their sun as with it off (\${drawn} cells of \${it.crowd.shown} dots)\`);
    const other = it.galaxy.systems.findIndex((s, j) => j !== it.k && Math.hypot(s.x - it.system.x, s.y - it.system.y, s.z - it.system.z) > 700);
    ST.goTo(it.galaxy, other, O.galaxyValues(it.state, it.v));
    it.step(900);
    ok(!it.crowd.near.has(it.k), '13: with the gear on, out of sight its crowd is put down');
  } finally {
    GEAR.gearStars(false);
  }
}

// 12. What it leans on is there.
`,
  ],
]);
edit(path.join(__dirname, '..', 'mutate-crowd-hookup.cjs'), [
  [
    "  { name: \"part 9: the aim knows no heart\", file: 'cyclical/aim-path.ts', from: 'makeLiveStepper({ hearts, quiet: true })', to: 'makeLiveStepper()' },\n",
    "  { name: \"part 9: the aim knows no heart\", file: 'cyclical/aim-path.ts', from: 'makeLiveStepper({ hearts, quiet: true })', to: 'makeLiveStepper()' },\n" +
      "  { name: 'G1: the dots name no system', file: HOOK, from: '    dots.system[n] = k;\\n', to: '' },\n" +
      "  { name: 'G1: a system measured in the galaxy\\'s numbers', file: HOOK, from: '  ({ x, y, z } = inFrameOf(galaxy, x, y, z, k, framed));\\n', to: '' },\n",
  ],
]);
console.log('ok');
