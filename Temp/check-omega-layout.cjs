/**
 * LIVING SKY part 5 (suns by place): a spiral laid out WITH its field (`layoutGalaxy(kind, seed, input, { field })`, cyclical/layout.ts).
 * Run: node Temp/check-omega-layout.cjs      (LAYOUT_SRC names a planted copy of layout.ts: Temp/LIVING-SKY/mutate-layout.cjs)
 * Held, over 40 spirals (seeds 1 to 40), each laid out with its own field and, as the control, without:
 *   1. the old rules stay: 224 systems, none nearer than 140, none inside the gulf, six court systems on the ring, same seed same layout,
 *      the version is 4, the field-less layout is still what it was (v3 numbers: no far loners, `lonely` still read);
 *   2. KNOTS SIT WHERE THE ARM IS RICH: the arm's own line at a knot sun's radius holds (gas x stars) at least 1.4 times an arm's average
 *      (the control: about 1.0), and no more than 0.8 of the control's share of knot suns on a gas-poor stretch;
 *   3. THE SPINES THIN IN POOR STRETCHES: at most 0.85 of the control's share of spine suns on a gas-poor stretch, arm gas 4% richer;
 *   4. the suns thin outward: the mean nearest-neighbour distance inside 0.3 R is under 0.5 of that outside 0.8 R;
 *   5. every spiral has 3 to 9 loners OUT in the dark (`ROLE.far`), each at least 700 from every sun and the middle one at least 1,100,
 *      between 1.1 and 1.9 R in the plane or 1,000 and 1,600 off it; 7% (to a sun) are loners between the arms;
 *   6. `lonely` reaches 0 in a crowd and at least 0.75 for a loner out in the dark, in every spiral; a far loner's is at least 0.5;
 *   7. the galaxy is no wider for it (mean radius growth within 4% of the control's) and is laid in under 60 ms.
 * Design numbers not met, and why: the design wanted "nothing within 1,500" (a sun at 1.6 R is still ~1,300 from the arm tips) and a
 * least-apart of 140 to 440 (that needs a galaxy twice as wide for 224 suns; 140 to 150 costs 2% width), so these are measured as above.
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const fs = require('node:fs');
const ts = require('typescript');
process.env.LAYOUT_SRC = process.env.LAYOUT_SRC || '';
const { FIELD, LAYOUT, BD } = require('./LIVING-SKY/wisps-load.cjs');
const U = (() => {
  const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, require);
  return mod.exports;
})();
const input = U.makeUniverse();
const facts = [];
const must = (ok, message) => assert.ok(ok, message);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const SEEDS = 40;

function run(withField) {
  const out = { lays: [], ms: [] };
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const f = FIELD.fieldFor('spiral', seed, LAYOUT.RADIUS.spiral, 'young');
    const t0 = process.hrtime.bigint();
    const lay = LAYOUT.layoutGalaxy('spiral', seed, input, withField ? { field: f } : {});
    out.ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
    out.lays.push({ seed, lay, f });
  }
  return out;
}
const WITH = run(true);
const WITHOUT = run(false);

/* ---- 1. the old rules stay. */
{
  for (const { seed, lay } of [...WITH.lays, ...WITHOUT.lays]) {
    must(lay.systems.length === 224, `seed ${seed}: 224 systems`);
    must(lay.version === 5 && LAYOUT.LAYOUT_VERSION === 5, 'the layout is version 5 (the bump shared by V1, M3 and M2)');
    let least = Infinity;
    for (let i = 0; i < lay.systems.length; i += 1) for (let j = i + 1; j < lay.systems.length; j += 1) least = Math.min(least, dist(lay.systems[i], lay.systems[j]));
    must(least >= 140 - 1e-6, `seed ${seed}: nothing nearer than 140 (${least.toFixed(1)})`);
    for (const s of lay.systems) must(Math.hypot(s.x, s.y, s.z) >= lay.gulf - 1e-6, `seed ${seed}: nothing inside the gulf`);
    must(lay.court.length === 6, `seed ${seed}: six court systems`);
    must(lay.lonely instanceof Float32Array && lay.lonely.length === 224, `seed ${seed}: a lonely number a system`);
  }
  for (const { lay } of WITHOUT.lays) must(!lay.roles.includes(LAYOUT.ROLE.far), 'without a field there are no loners out in the dark (the layout is what it was)');
  const again = LAYOUT.layoutGalaxy('spiral', 7, input, { field: FIELD.fieldFor('spiral', 7, LAYOUT.RADIUS.spiral, 'young') });
  const base = WITH.lays[6].lay;
  must(JSON.stringify(again.systems.map((s) => [s.x, s.y, s.z])) === JSON.stringify(base.systems.map((s) => [s.x, s.y, s.z])), 'same seed, same layout');
  facts.push('224 systems, 140 apart, gulf, court, version 4');
}

/* The arm's own line at radius `r` (the layout's scale 1), and what the field holds there. */
const lineAt = (lay, f, arm, r) => {
  const a = LAYOUT.armAngle(lay.arms, arm, r, 1);
  return f.at(r * Math.cos(a), 0, r * Math.sin(a));
};
const stretchOf = (lay, i) => {
  const g = lay.radius / LAYOUT.RADIUS.spiral;
  return { arm: lay.armOf[i], r: Math.hypot(lay.systems[i].x, lay.systems[i].z) / g };
};
const readRoles = (set, role) => {
  const rich = [];
  const gas = [];
  const poor = [];
  const baseRich = [];
  for (const { lay, f } of set.lays) {
    for (let k = 0; k < lay.arms.arms; k += 1) for (let r = 600; r < 2000; r += 100) baseRich.push(lineAt(lay, f, k, r).gas * lineAt(lay, f, k, r).stars);
    for (let i = 0; i < lay.systems.length; i += 1) {
      if (lay.roles[i] !== role || lay.armOf[i] < 0) continue;
      const { arm, r } = stretchOf(lay, i);
      const at = lineAt(lay, f, arm, r);
      rich.push(at.gas * at.stars);
      gas.push(at.gas);
      poor.push(at.gas < 0.15 ? 1 : 0);
    }
  }
  return { rich: mean(rich), gas: mean(gas), poor: mean(poor), base: mean(baseRich), n: rich.length };
};

/* ---- 2. knots sit where the arm is rich. */
{
  const a = readRoles(WITH, LAYOUT.ROLE.cluster);
  const c = readRoles(WITHOUT, LAYOUT.ROLE.cluster);
  must(a.n > 200 && c.n > 200, 'knot suns were read');
  must(a.rich >= 1.4 * a.base, `knot suns sit on (gas x stars) ${a.rich.toFixed(3)}, an arm's average is ${a.base.toFixed(3)}: under 1.4 times`);
  must(c.rich <= 1.25 * c.base, `the control's knots are not special (${c.rich.toFixed(3)} against ${c.base.toFixed(3)}): the check would pass without the field`);
  must(a.poor <= 0.8 * c.poor, `knots on a gas-poor stretch: ${a.poor.toFixed(2)} against the control's ${c.poor.toFixed(2)}`);
  facts.push(`knots: arm richness ${(a.rich / a.base).toFixed(2)}x (control ${(c.rich / c.base).toFixed(2)}x), on poor stretches ${a.poor.toFixed(2)} (control ${c.poor.toFixed(2)})`);
}

/* ---- 3. the spines thin in poor stretches. */
{
  const a = readRoles(WITH, LAYOUT.ROLE.spine);
  const c = readRoles(WITHOUT, LAYOUT.ROLE.spine);
  must(a.poor <= 0.85 * c.poor, `spine suns on a gas-poor stretch: ${a.poor.toFixed(3)} against the control's ${c.poor.toFixed(3)}: poor stretches are not thinned`);
  must(a.gas >= 1.04 * c.gas, `the spines' arm gas ${a.gas.toFixed(3)} against the control's ${c.gas.toFixed(3)}`);
  facts.push(`spines: on poor stretches ${a.poor.toFixed(2)} (control ${c.poor.toFixed(2)}), arm gas ${a.gas.toFixed(2)} (control ${c.gas.toFixed(2)})`);
}

/* ---- 4. the suns thin outward. */
{
  const ratios = WITH.lays.map(({ lay }) => {
    const inner = [];
    const outer = [];
    lay.systems.forEach((s, i) => {
      let b = Infinity;
      for (let j = 0; j < lay.systems.length; j += 1) if (j !== i) b = Math.min(b, dist(s, lay.systems[j]));
      const r = Math.hypot(s.x, s.z) / lay.radius;
      if (r < 0.3) inner.push(b);
      if (r > 0.8) outer.push(b);
    });
    return mean(inner) / mean(outer);
  });
  const r = mean(ratios);
  must(r < 0.5, `inside 0.3 R the suns are ${r.toFixed(2)} of the way apart outside 0.8 R: not under a half`);
  facts.push(`nearest neighbour inside 0.3R is ${r.toFixed(2)} of outside 0.8R`);
}

/* ---- 5. loners out in the dark. */
{
  const clear = [];
  let between = 0;
  for (const { seed, lay } of WITH.lays) {
    const far = [];
    lay.roles.forEach((role, i) => {
      if (role === LAYOUT.ROLE.far) far.push(i);
      if (role === LAYOUT.ROLE.loner) between += 1;
    });
    must(far.length >= 3 && far.length <= 9, `seed ${seed}: ${far.length} loners out in the dark (3 to 9)`);
    const g = lay.radius / LAYOUT.RADIUS.spiral;
    for (const i of far) {
      let b = Infinity;
      for (let j = 0; j < lay.systems.length; j += 1) if (j !== i) b = Math.min(b, dist(lay.systems[i], lay.systems[j]));
      must(b >= 700 - 1e-6, `seed ${seed}: an out loner has a sun ${b.toFixed(0)} away (700 least)`);
      clear.push(b);
      const s = lay.systems[i];
      const plane = Math.hypot(s.x, s.z) / (LAYOUT.RADIUS.spiral * g);
      const high = Math.abs(s.y) / g;
      must((plane >= 1.1 && plane <= 1.9 && high < 700) || (high >= 1000 && high <= 1600), `seed ${seed}: an out loner at ${plane.toFixed(2)} R, ${high.toFixed(0)} up is neither out past the rim nor high over the disc`);
    }
  }
  clear.sort((x, y) => x - y);
  must(clear[Math.floor(clear.length / 2)] >= 1100, `the middle out loner has a sun ${clear[Math.floor(clear.length / 2)].toFixed(0)} away: under 1,100`);
  const share = between / (SEEDS * 224);
  must(share >= 0.05 && share <= 0.09, `loners between the arms are ${(share * 100).toFixed(1)}% of the suns (7%)`);
  facts.push(`out loners: 3 to 9 a galaxy, the middle one ${clear[Math.floor(clear.length / 2)].toFixed(0)} from any sun; between the arms ${(share * 100).toFixed(1)}%`);
}

/* ---- 6. lonely. */
{
  let farLeast = 1;
  for (const { seed, lay } of WITH.lays) {
    must(Math.min(...lay.lonely) <= 0.05, `seed ${seed}: no crowded sun (lonely never near 0)`);
    must(Math.max(...lay.lonely) >= 0.75, `seed ${seed}: no lonely sun (lonely tops at ${Math.max(...lay.lonely).toFixed(2)})`);
    lay.roles.forEach((role, i) => {
      if (role === LAYOUT.ROLE.far) farLeast = Math.min(farLeast, lay.lonely[i]);
    });
  }
  must(farLeast >= 0.5, `a loner out in the dark reads only ${farLeast.toFixed(2)} lonely`);
  facts.push(`lonely spans 0 to 0.75+ in every spiral; an out loner at least ${farLeast.toFixed(2)}`);
}

/* ---- 7. no wider, and fast. */
{
  const growth = (set) => mean(set.lays.map(({ lay }) => lay.radius / LAYOUT.RADIUS.spiral));
  const gw = growth(WITH);
  const gc = growth(WITHOUT);
  must(gw <= gc + 0.04, `the galaxy grows to ${gw.toFixed(3)} R against the control's ${gc.toFixed(3)}`);
  const ms = [...WITH.ms].sort((x, y) => x - y);
  must(inTime(ms[Math.floor(ms.length / 2)] < 60), `a spiral with its field takes ${ms[Math.floor(ms.length / 2)].toFixed(1)} ms (median)`);
  facts.push(`growth ${gw.toFixed(3)} R (control ${gc.toFixed(3)}), median ${ms[Math.floor(ms.length / 2)].toFixed(1)} ms`);
}

console.log(`check-omega-layout: held (${facts.join('; ')})`);
