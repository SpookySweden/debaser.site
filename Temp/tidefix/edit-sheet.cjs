const fs = require('fs');
const f = 'scripts/omega-tide-sheet.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("SW.path, SW.length, 1e9, [], FOLD);\n  for (;;) { const r = it['next'](); if (r.done) return r.value; }\n};", "SW.path, SW.length, 1e9, [], FOLD, SW.mean);\n  for (;;) { const r = it['next'](); if (r.done) return r.value; }\n};");
rep("const H = ROWS.length * SIDE + (ROWS.length + 2) * GAP + STRIP;", "const H = (ROWS.length + 1) * SIDE + (ROWS.length + 3) * GAP + STRIP; // the rows, the pairs' row, the strip");
rep("        put(a, b, INK[side]);\n      }\n    }\n    text(`${stage(f)}", "        if (a >= x0 && a < x0 + SIDE && b >= y0 && b < y0 + SIDE) put(a, b, INK[side]); // each still is drawn inside its own square\n      }\n    }\n    text(`${stage(f)}");
const pairs = `
// THE PAIRS (GALAXY-LIFE 20.8): the blended tide beside the twice-keys run's truth, same framing, at the moment of the largest blend
// error (the interval whose 90th-percentile error, row 1's pair, is the largest) and at the key interval nearest moment 0.330. The truth is
// the finer run's own key at the interval's middle (kept numbers, no curve). Rows: both WITH, ONE EACH. Four stills a moment:
// WITH blend, WITH truth, ONE EACH blend, ONE EACH truth. Beside them, in numbers: how many stars the blend puts OUTSIDE the range
// of its two keys' radii (by more than 0.05 R) while the truth does not (that is the cubic overshooting), and how many are outside in both.
const fineOf = (ta, tb) => { const k0 = T.TIDE.refine; T.TIDE.refine = 2; try { return run(ta, tb); } finally { T.TIDE.refine = k0; } };
{
  const pairRows = [[1, 1, 'BOTH WITH'], [1, -1, 'ONE EACH']];
  const runs = pairRows.map(([ta, tb]) => ({ base: run(ta, tb), fine: fineOf(ta, tb) }));
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  const { base: b0, fine: f0 } = runs[0];
  let worstK = 0;
  let worstP = -1;
  for (let k = 0; k < b0.keys - 1; k += 1) {
    const errs = [];
    for (let d = 0; d < 2; d += 1) {
      const sd = b0.sides[d];
      for (let i = 0; i < sd.stars; i += 5) {
        if (Math.abs(sd.dr[k * sd.count + i]) === 32767 || Math.abs(sd.dr[(k + 1) * sd.count + i]) === 32767) continue;
        T.starAt(b0, f0.keyF[2 * k + 1], d, i, a);
        T.keyOf(f0, d, 2 * k + 1, i, b);
        errs.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / R);
      }
    }
    errs.sort((p, q) => p - q);
    const p90 = errs[Math.floor(errs.length * 0.9)];
    if (p90 > worstP) { worstP = p90; worstK = k; }
  }
  const nearK = (fm) => { let best = 0; for (let k = 0; k < b0.keys - 1; k += 1) if (Math.abs(f0.keyF[2 * k + 1] - fm) < Math.abs(f0.keyF[2 * best + 1] - fm)) best = k; return best; };
  const picks = [[worstK, 'WORST'], [nearK(0.33), 'AT 0.330']];
  const y0 = GAP + ROWS.length * (SIDE + GAP);
  const radius = (sd, i, o) => { const ring = Math.floor(i / T.TIDE.round); return Math.hypot(sd.ringR[ring] * Math.cos(sd.theta0[i]) + o[0], sd.ringR[ring] * Math.sin(sd.theta0[i]) + o[2]); };
  let col = 0;
  for (const [k, what] of picks) {
    const fm = f0.keyF[2 * k + 1];
    runs.forEach(({ base, fine }, r) => {
      let blendOnly = 0;
      let both = 0;
      let truthOnly = 0;
      let counted = 0;
      for (const kind of ['BLEND', 'TRUTH']) {
        const x0 = GAP + col * (SIDE + GAP);
        const to = (wx, wz) => [x0 + Math.round((wx / SPAN + 0.5) * SIDE), y0 + Math.round((wz / SPAN + 0.5) * SIDE)];
        SW.path(fm, p6);
        for (let gx = -4; gx <= 4; gx += 1) for (let gz = -4; gz <= 4; gz += 1) { const [pa, pb] = to(gx * 2 * R, gz * 2 * R); put(pa, pb, [40, 36, 58]); }
        for (let side = 0; side < 2; side += 1) {
          const sd = base.sides[side];
          for (let i = 0; i < sd.stars; i += 1) {
            if (kind === 'BLEND') T.starAt(base, fm, side, i, o);
            else T.keyOf(fine, side, 2 * k + 1, i, o);
            const ring = Math.floor(i / T.TIDE.round);
            const dx = sd.ringR[ring] * Math.cos(sd.theta0[i]) + o[0];
            const dz = sd.ringR[ring] * Math.sin(sd.theta0[i]) + o[2];
            const [pa, pb] = to((side === 0 ? p6[0] : p6[3]) + dx, (side === 0 ? p6[2] : p6[5]) + dz);
            if (pa >= x0 && pa < x0 + SIDE && pb >= y0 && pb < y0 + SIDE) put(pa, pb, INK[side]);
            if (kind === 'BLEND' && side === 0 && Math.abs(sd.dr[k * sd.count + i]) < 32767 && Math.abs(sd.dr[(k + 1) * sd.count + i]) < 32767) {
              T.keyOf(base, 0, k, i, a);
              T.keyOf(base, 0, k + 1, i, b);
              const ra = radius(sd, i, a);
              const rb = radius(sd, i, b);
              const lo = Math.min(ra, rb) - 0.05 * R;
              const hi = Math.max(ra, rb) + 0.05 * R;
              const rBlend = radius(sd, i, o);
              T.keyOf(fine, 0, 2 * k + 1, i, a);
              const rTruth = radius(sd, i, a);
              const outB = rBlend < lo || rBlend > hi;
              const outT = rTruth < lo || rTruth > hi;
              counted += 1;
              if (outB && !outT) blendOnly += 1;
              else if (outB && outT) both += 1;
              else if (outT) truthOnly += 1;
            }
          }
        }
        text(\`\${what} \${kind} \${pairRows[r][2]} \${fm.toFixed(3)}\`, x0 + 4, y0 + 4, LABEL);
        col += 1;
      }
      lines.push(\`PAIR \${what} (key interval \${k}, moment \${fm.toFixed(4)}, hearts \${(Math.hypot(p6[3] - p6[0], p6[5] - p6[2]) / R).toFixed(2)} R apart), \${pairRows[r][2]}: of A's \${counted} stars, the radius the blend gives lies outside the range of the two keys' radii (by more than 0.05 R) for \${blendOnly} stars where the truth does not (the cubic overshooting), for \${both} where the truth is outside too (real), and for \${truthOnly} the truth only\`);
    });
  }
  lines.push(\`pairs: the worst interval is the one whose 90th-percentile blend error is the largest in row 1's pair (key interval \${worstK}, error \${(worstP * 100).toFixed(1)}%); the other pair is the interval whose middle is nearest moment 0.330\`);
}
`;
rep("// The strip: the blend's error by moment", pairs.replace(/\\`/g, '`').replace(/\\\$/g, '$') + "\n// The strip: the blend's error by moment");
rep("SW.path, SW.length, 1e9, [], FOLD); for (;;)", "SW.path, SW.length, 1e9, [], FOLD, SW.mean); for (;;)");
rep("const y0 = 3 * GAP + ROWS.length * SIDE;", "const y0 = GAP + (ROWS.length + 1) * (SIDE + GAP);");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
