const fs=require('fs');const p='Temp/check-cyclical-tide.cjs';let t=fs.readFileSync(p,'utf8');
const rep=(a,b)=>{const n=t.split(a).length-1;if(n!==1)throw new Error('count '+n+' for '+a.slice(0,70));t=t.split(a).join(b);};
rep(` * GL7 THE TIDE (app/lib/backdrops/cyclical/tide.ts), held to`,` * GL7 THE TIDE + GL7b THE TIDE'S KEYS (app/lib/backdrops/cyclical/tide.ts), held to`);
rep(` *   3. tideAt at a keyframe moment is the keyframe; between two keys it stays within BLEND_TOL of a run with twice the keys;`,` *   3. tideAt at a keyframe moment is the keyframe; between two keys it stays within the blend's bar (median 2% of a radius, 90th
 *      percentile 10%, 99th 40%) of a run with twice the keys, up to \`reliable\`;`);
rep(` *   8. bytes at most 1 MB an event;`,` *   8. bytes at most 1.5 MB an event; the keys are uneven (13 round each pass, a twelfth of an outer turn apart, 3 for the approach, the
 *      last key IS \`reliable\`, none after); tideAt and riderAt past it hold the last key; foldStart is the place at \`reliable\` and
 *      its rates are the last two keys' difference;`);
rep(`const make = (a, b, path_, length, riders = [], per = 1e9) => {
  const it = T.makeTide(a, b, path_, length, per, riders);`,`const PLAN = T.keyPlan(swing(1), disc());
const make = (a, b, path_, length, riders = [], per = 1e9, plan = PLAN) => {
  const it = T.makeTide(a, b, path_, length, plan, per, riders);`);
rep(`    const f = k / (pro.keys - 1);
    if (f < SW.moments.pass1`,`    const f = pro.f[k];
    if (f < SW.moments.pass1`);
// bytes
rep(`\${T.TIDE.keys} keys, \${T.TIDE.rings}`,`\${pro.keys} keys (the last at \${pro.end.toFixed(4)} = reliable), \${T.TIDE.rings}`);
rep(`; \${(T.TIDE.keys / ((SW.length * Math.sqrt(1 / Math.pow(R * R * 1.01, 1.5))) / (2 * Math.PI))).toFixed(2)} keys fall in one outer turn\`);
assert.ok(pro.bytes <= 1e6, 'at most 1 MB an event');`,`; make \${makeMs.toFixed(0)} ms here (not judged)\`);
assert.ok(pro.bytes <= 1.5e6, 'at most 1.5 MB an event');
{
  // the keys: uneven, round the passes, ending at reliable
  const half = (0.5 * T.outerTurn(A1)) / SW.length;
  const rel = SW.moments.reliable;
  assert.equal(pro.f[0], 0, 'the first key is moment 0');
  assert.equal(pro.f[pro.keys - 1], rel, 'the last key is reliable');
  assert.equal(pro.end, rel, 'the tide ends at reliable');
  for (let k = 1; k < pro.keys; k += 1) assert.ok(pro.f[k] > pro.f[k - 1], 'keys rise');
  assert.ok(pro.f.every((x) => x <= rel), 'no key after reliable');
  for (const pass of [SW.moments.pass1, SW.moments.pass2]) {
    const inside = [...pro.f].filter((x) => x >= pass - half - 1e-9 && x <= pass + half + 1e-9);
    assert.equal(inside.length, T.TIDE.keyPerTurn + 1, 'a window of half an outer turn each side of a pass holds a key every twelfth of a turn');
    for (let i = 1; i < inside.length; i += 1) assert.ok(Math.abs((inside[i] - inside[i - 1]) * SW.length - T.outerTurn(A1) / T.TIDE.keyPerTurn) < 1e-6 * T.outerTurn(A1), 'a twelfth of an outer turn apart');
  }
  const approach = [...pro.f].filter((x) => x < SW.moments.pass1 - half - 1e-9);
  assert.equal(approach.length, T.TIDE.approachKeys, 'three keys for the approach');
  const gaps = [...pro.f].slice(1).map((x, i) => x - pro.f[i]);
  assert.ok(Math.max(...gaps) > 3 * Math.min(...gaps), 'the keys are uneven');
  say(\`keys: \${pro.keys}, \${approach.length} for the approach, 13 round each pass, the gap runs \${(Math.min(...gaps) * SW.length / T.outerTurn(A1)).toFixed(3)} to \${(Math.max(...gaps) * SW.length / T.outerTurn(A1)).toFixed(2)} outer turns\`);
}`);
// tideAt at key
rep(`  for (const k of [0, 7, 15, 22, pro.keys - 1]) {`,`  for (const k of [0, 5, 12, 19, 28, 33, pro.keys - 1]) {`);
rep(`        T.tideAt(pro, k / (pro.keys - 1), 0, s.ringR[ring], theta, o);
        T.keyOf(pro, 0, k, ring`,`        T.tideAt(pro, pro.f[k], 0, s.ringR[ring], theta, o);
        T.keyOf(pro, 0, k, ring`);
rep(`  const keys0 = T.TIDE.keys;
  T.TIDE.keys = 2 * (keys0 - 1) + 1;
  const fine = make(A1, B1, SW.path, SW.length);
  T.TIDE.keys = keys0;
  {`,`  const keys0 = pro.keys;
  const fine = make(A1, B1, SW.path, SW.length, [], 1e9, T.refinePlan(PLAN));
  assert.equal(fine.keys, 2 * keys0 - 1, 'twice the keys');
  {`);
rep(`    const f = (2 * k + 1) / (fine.keys - 1);
    for`,`    const f = fine.f[2 * k + 1];
    for`);
rep(`  if (!process.env.TIDE_SKIP_BLEND) assert.ok(at(0.5) <= 0.05 && at(0.9) <= 1.5, 'a blend stays within its stated tolerance of the finer run (median 5% of R, 90th percentile 1.5 R)');`,`  if (!process.env.TIDE_SKIP_BLEND) {
    assert.ok(at(0.5) < 0.02, 'blend bar: median under 2% of a radius');
    assert.ok(at(0.9) < 0.10, 'blend bar: 90th percentile under 10% of a radius');
    assert.ok(at(0.99) < 0.40, 'blend bar: 99th percentile under 40% of a radius');
  }
  // hold at the end: past reliable (and at 1) the last key is read, never run on
  {
    const a = [0, 0, 0];
    const b = [0, 0, 0];
    const last = pro.keys - 1;
    for (const i of [0, 700, 1535]) {
      const ring = Math.floor(i / T.TIDE.round);
      T.tideAt(pro, pro.end, 0, s.ringR[ring], s.theta0[i], a);
      for (const f of [pro.end + 1e-6, (pro.end + 1) / 2, 1, 7]) {
        T.tideAt(pro, f, 0, s.ringR[ring], s.theta0[i], b);
        assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-9, 'tideAt past reliable holds the last key');
      }
      T.keyOf(pro, 0, last, i, b);
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6 * R, 'tideAt at reliable is the last key');
    }
  }`);
fs.writeFileSync(p,t);
