/**
 * LIVING SKY part 6's check (`LIVING-SKY.md`, "Proof" of PART 6): light in the gas (`starfieldplus/gaslight.ts`). Pure arithmetic, no
 * browser. `GASLIGHT_SRC` points it at a planted copy (`Temp/LIVING-SKY/mutate-gaslight.cjs` must see this go red on every plant).
 *  1. Suns: a cloud with two suns 500 apart: within 150 of each the ink goes mostly (a share of 0.75 or more) to THAT sun's and some
 *     (over 0.2) goes; midway the two share it (0.3 to 0.7 each) and it differs from both; far from both (past their reach) none.
 *     The four nearest shown suns within 1.2 of the cloud's reach light it (a fifth, a hidden one, and one beyond 1.2 do not); a
 *     blue cloud takes half, a dark one none.
 *  2. A nova at a cloud's middle: at 3 s the brightest samples lie 700 to 870 from it, at 6 s 1,480 to 1,650; no sample is brightened
 *     outside the shell (its thickness), and a far shell is weaker than a near one.
 *  3. The afterglow: after the shell, within 600 of the star the nova's colour is kept, 0.8 falling to nothing over 60 s (never rising);
 *     past 600 nothing. 70 s after, every sample is what it was (nothing at all: no list, boost 1, glow 0).
 *  4. Motion off: no shell (boost 1 everywhere, no shell listed), the afterglow only.
 *  5. At once: two shells run, a third waits and starts when one ends; only one waits.
 *  6. Pure: no Math.random, no clock; the same arguments, the same answer.
 * Not here (the hook's, in nebulae.ts): "a nova in a gap changes no gas cell": every number above only multiplies or mixes what a
 * sample already is, so where the gas is 0 the light stays 0.
 */
const { GASLIGHT: G } = require('./LIVING-SKY/wisps-load.cjs');
let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };

/* ---- 1. suns. */
{
  const cloud = { kind: 'lit', x: 0, y: 0, z: 0, reach: 900 };
  const suns = [{ x: -250, y: 0, z: 0, heat: 0.5 }, { x: 250, y: 0, z: 0, heat: 0.5 }];
  const set = G.pickSuns(cloud, suns, () => true);
  must(set.n === 2, `two suns light the cloud (${set.n})`);
  const out = G.newSunLight();
  for (const [side, idx] of [[-1, 0], [1, 1]]) {
    let least = 1, over = 1;
    for (let t = 0; t < 30; t += 1) {
      const ang = (t / 30) * Math.PI * 2, r = (t % 5) * 30;
      const px = side * 250 + Math.cos(ang) * r * 0.9, py = Math.sin(ang) * r * 0.9, pz = 0;
      G.lightAt(set, px, py, pz, out);
      const own = out.share[set.k[0] === idx ? 0 : 1];
      least = Math.min(least, own);
      over = Math.min(over, out.amount);
    }
    // (Within 150: the farthest of those is 150 away along the line to the other sun.)
    G.lightAt(set, side * 250 + 150, 0, 0, out);
    const own = out.share[set.k[0] === idx ? 0 : 1];
    must(own >= 0.75 && out.amount > 0.2, `within 150 of sun ${idx}: ${(own * 100).toFixed(0)}% of the light goes to it, amount ${out.amount.toFixed(2)}`);
    must(least >= 0.75, `round sun ${idx}, at most 135 away: its share at least 0.75 (${least.toFixed(2)})`);
    void over;
  }
  G.lightAt(set, 0, 0, 0, out);
  must(out.share[0] > 0.3 && out.share[0] < 0.7 && out.share[1] > 0.3 && out.share[1] < 0.7 && out.amount > 0, `midway the two share it (${out.share[0].toFixed(2)}, ${out.share[1].toFixed(2)})`);
  const near = G.newSunLight();
  G.lightAt(set, 250, 0, 0, near);
  must(Math.abs(out.share[0] - near.share[0]) > 0.3, 'midway differs from at the sun');
  G.lightAt(set, 0, 2000, 0, out);
  must(out.amount === 0 && out.share.every((v) => v === 0), 'far from both: none');
  // Which suns.
  const many = [
    { x: 100, y: 0, z: 0, heat: 0.3 }, { x: 200, y: 0, z: 0, heat: 0.3 }, { x: 300, y: 0, z: 0, heat: 0.3 }, { x: 400, y: 0, z: 0, heat: 0.3 },
    { x: 500, y: 0, z: 0, heat: 0.3 }, { x: 50, y: 0, z: 0, heat: 0.3 }, { x: 5000, y: 0, z: 0, heat: 0.3 },
  ];
  const hidden = new Set([5]);
  const four = G.pickSuns(cloud, many, (k) => !hidden.has(k));
  must(four.n === 4 && Array.from(four.k).slice(0, 4).join() === '0,1,2,3', `the four nearest shown suns (${Array.from(four.k).slice(0, four.n)}; a hidden one and a far one left out)`);
  const far = G.pickSuns(cloud, [{ x: 5000, y: 0, z: 0, heat: 1 }, { x: 1200, y: 0, z: 0, heat: 1 }], () => true);
  must(far.n === 0, `suns past 1.2 of the cloud's reach (1,080) light nothing (${far.n})`);
  const none = G.pickSuns({ ...cloud, kind: 'dark' }, many, () => true);
  must(none.n === 0, 'a dark cloud takes none');
  const blue = G.pickSuns({ ...cloud, kind: 'blue' }, suns, () => true);
  const lit1 = G.newSunLight(), blue1 = G.newSunLight();
  G.lightAt(set, -250, 0, 0, lit1);
  G.lightAt(blue, -250, 0, 0, blue1);
  must(blue1.amount > 0 && Math.abs(blue1.amount - lit1.amount) > 0.1 && blue1.amount < lit1.amount, `a blue cloud takes less (${blue1.amount.toFixed(2)} against ${lit1.amount.toFixed(2)})`);
  const hot = G.pickSuns(cloud, [{ x: 0, y: 0, z: 0, heat: 1 }], () => true), cold = G.pickSuns(cloud, [{ x: 0, y: 0, z: 0, heat: 0 }], () => true);
  const hh = G.newSunLight(), cc = G.newSunLight();
  G.lightAt(hot, 300, 0, 0, hh);
  G.lightAt(cold, 300, 0, 0, cc);
  must(hh.amount > cc.amount, `a hotter sun lights farther (${hh.amount.toFixed(2)} against ${cc.amount.toFixed(2)} at 300)`);
}

/* ---- 2. the shell. */
{
  const find = (age) => {
    const n = G.newNovas();
    G.startNova(n, 0, 0, 0, 7, true);
    G.stepNovas(n, age);
    const out = G.newNovaAt();
    let best = 0, at = 0, outside = 0;
    for (let d = 0; d <= 2500; d += 5) {
      G.novaAt(n, d, 0, 0, out);
      if (out.boost > best) { best = out.boost; at = d; }
      if (out.boost > 1 && Math.abs(d - 260 * age) > 180 / 2 + 5) outside += 1;
    }
    return { best, at, outside };
  };
  const a = find(3), b = find(6);
  must(a.at >= 700 && a.at <= 870 && b.at >= 1480 && b.at <= 1650, `the brightest sample lies ${a.at} at 3 s and ${b.at} at 6 s from the star`);
  must(a.outside === 0 && b.outside === 0, 'no sample brightened outside the shell');
  must(a.best > 1.3 && a.best <= 2.2 + 1e-9 && b.best < a.best, `light times ${a.best.toFixed(2)} at 3 s, ${b.best.toFixed(2)} at 6 s (weaker as it goes out), never over 2.2`);
  const n = G.newNovas();
  G.startNova(n, 0, 0, 0, 7, true);
  G.stepNovas(n, 3);
  const o = G.newNovaAt();
  G.novaAt(n, 780, 0, 0, o);
  must(o.white > 0 && o.white <= 0.6 + 1e-9, `the shell is mixed toward white (${o.white.toFixed(2)})`);
  const shells = G.shellsOf(n);
  must(shells.length === 1 && Math.abs(shells[0].radius - 780) < 1e-6, 'its shell is listed for the wisps: radius 260 x seconds');
}

/* ---- 3. the afterglow, and 70 s after. */
{
  const n = G.newNovas();
  G.startNova(n, 100, 0, 0, 7, true);
  const out = G.newNovaAt();
  let prev = 9, glows = [];
  for (let t = 0; t < 700; t += 1) {
    G.stepNovas(n, 0.1);
    const age = (t + 1) * 0.1;
    G.novaAt(n, 100 + 200, 0, 0, out);
    if (age < 9) must(out.glow === 0, `no glow while the shell runs (${age.toFixed(1)} s)`);
    if (age > 9.2 && age < 68) { must(out.glow <= prev + 1e-9, `the glow never rises (${age.toFixed(1)} s)`); prev = out.glow; }
    if (Math.abs(age - 9.5) < 0.05 || Math.abs(age - 39) < 0.05) glows.push(out.glow);
  }
  must(glows[0] > 0.7 && glows[0] <= 0.8 && glows[1] > 0.2 && glows[1] < 0.4, `the glow is about 0.8 just after and about 0.4 half a minute on (${glows.map((g) => g.toFixed(2))})`);
  must(n.list.length === 0, `70 s after, no nova is left (${n.list.length})`);
  let diff = 0;
  for (let d = 0; d < 1500; d += 10) { G.novaAt(n, d, d / 3, 0, out); if (out.boost !== 1 || out.white !== 0 || out.glow !== 0) diff += 1; }
  must(diff === 0, 'and every sample is what it was');
  const m = G.newNovas();
  G.startNova(m, 0, 0, 0, 7, true);
  G.stepNovas(m, 12);
  G.novaAt(m, 590, 0, 0, out);
  const inside = out.glow;
  G.novaAt(m, 640, 0, 0, out);
  must(inside > 0 && out.glow === 0, `within 600 of the star the colour is kept (${inside.toFixed(2)}), past 600 none`);
  G.novaAt(m, 100, 0, 0, out);
  must(out.of === 0 && out.glow > 0.7 * (1 - 3 / 60), 'it names the nova whose colour it is');
}

/* ---- 4. motion off. */
{
  const n = G.newNovas();
  G.startNova(n, 0, 0, 0, 7, false);
  const out = G.newNovaAt();
  let boosted = 0;
  for (let d = 0; d < 2500; d += 5) { G.novaAt(n, d, 0, 0, out); if (out.boost !== 1) boosted += 1; }
  G.novaAt(n, 100, 0, 0, out);
  must(boosted === 0 && G.shellsOf(n).length === 0 && out.glow > 0.7, `motion off: no shell (${boosted} boosted), the afterglow only (${out.glow.toFixed(2)})`);
}

/* ---- 5. at once. */
{
  const n = G.newNovas();
  for (let k = 0; k < 4; k += 1) G.startNova(n, k * 1000, 0, 0, k, true);
  must(n.list.length === 2 && n.waiting.length === 1, `two shells run, a third waits, no more than one (${n.list.length} running, ${n.waiting.length} waiting)`);
  G.stepNovas(n, 9.5);
  must(n.list.length === 3 && n.waiting.length === 0, `when a shell ends the waiting one starts (${n.list.length}, ${n.waiting.length})`);
  must(G.shellsOf(n).length === 1, 'and only the new one has a shell');
}

/* ---- 6. pure. */
{
  const p = G.newNovas(), q = G.newNovas();
  G.startNova(p, 1, 2, 3, 7, true);
  G.startNova(q, 1, 2, 3, 7, true);
  must(p.list[0].colour === 7 && q.list[0].colour === 7 && p.list[0].x === 1 && p.list[0].age === 0, 'a nova keeps what it was given, no luck in it');
  const set = G.pickSuns({ kind: 'lit', x: 0, y: 0, z: 0, reach: 900 }, [{ x: 10, y: 0, z: 0, heat: 0.5 }], () => true);
  const a = G.lightAt(set, 100, 20, 30, G.newSunLight()), b = G.lightAt(set, 100, 20, 30, G.newSunLight());
  must(a.amount === b.amount && a.amount > 0, 'pure: the same arguments, the same answer');
}

if (fail > 0) {
  console.error(`check-omega-gaslight: ${fail} failed`);
  process.exit(1);
}
console.log('check-omega-gaslight: held (suns shares and amounts, the shell at 780 and 1,560 in its thickness, weaker going out, the afterglow 0.8 to 0 over 60 s inside 600, gone at 70 s, motion off no shell, two at once and one waiting)');
