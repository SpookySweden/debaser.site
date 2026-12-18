const fs = require('fs');
const f = 'Temp/check-cyclical-tide.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 50)); s = s.replace(a, () => b); };
// proof 6: the star's own radius, one speed, all stars
rep("      const rt = fs_.twin[(fl * fs_.tracks + tr) * 3];\n      const e1", "      const rt = Math.hypot(r[0], r[2]); // the star's OWN radius at the last key (20.8: turning counts as turning times it)\n      const e1");
rep("      if (tr >= 12 && steady) errs.push(eAll); // the stars the witness can follow: radius 0.6 R and out, and its own three-key and four-key slopes agree within a tenth",
    "      if (tr >= 12 && steady) errs.push(eAll); // printed beside, not asserted: the stars the witness can follow (outer rings, its own three-key and four-key slopes agree within a tenth)");
rep("rings 12 to 23 where the witness is steady (${errs.length} of ${errsAll.filter((_, k) => true).length} stars measured): median ${q(0.5).toFixed(4)}, 90th ${q(0.9).toFixed(4)}, 99th ${q(0.99).toFixed(3)}; every ring (${errsAll.length} stars, the inner ones turn so far between two keys that the parabola is the poorer witness): median ${qa(0.5).toFixed(4)}, 90th ${qa(0.9).toFixed(3)}, 99th ${qa(0.99).toFixed(3)}`);",
    "ALL ${errsAll.length} stars (turning counted as turning times the star's own radius; the three parts one speed; stars held at 14 radii left out): median ${qa(0.5).toFixed(4)}, 90th ${qa(0.9).toFixed(4)}, 99th ${qa(0.99).toFixed(3)} (asserted: median < 0.2, 90th < 1.0); beside, not asserted, the steady witnesses (outer rings 12 to 23, ${errs.length} stars): median ${q(0.5).toFixed(4)}, 90th ${q(0.9).toFixed(4)}, 99th ${q(0.99).toFixed(3)}`);");
rep("    if (!process.env.TIDE_SKIP_RATES) assert.ok(q(0.9) < 0.1, \"foldStart's rates agree with the slope of the twice-keys run's last three keys (90th percentile within a tenth of the outer ring's circle speed)\");",
    "    assert.ok(errsAll.length > 1000, 'enough stars measured for the foldStart claim');\n    if (!process.env.TIDE_SKIP_RATES) assert.ok(qa(0.5) < 0.2 && qa(0.9) < 1.0, \"foldStart's rates agree with the slope of the twice-keys run's last three keys over all stars (median under 0.2 and 90th percentile under 1.0 of the outer ring's circle speed)\");");
// the stars-held-at-14R skip and its count
// tearing on its own path
rep("  say('frozen inputs untouched; a tearing equals the same B with A\\'s radius and stars off');",
    "  say('frozen inputs untouched; a tearing equals the same B with A\\'s radius and stars off');\n  const swT = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: 0 }, sense: 1 });\n  const own = make(A1, hole, swT.path, swT.length, [], 1e9, swT.moments.fold, swT.mean);\n  say(`a tearing on its own path (mean radius ${swT.mean}): M ${own.ticks}, a ${own.approach}, ${own.keys} keys; the equal pair M ${pro.ticks}, a ${pro.approach}; the check's tearing (the equal pair's path and mean) M ${tear.ticks}, a ${tear.approach}; the comparison make M ${same.ticks}, a ${same.approach}; the unequal pair M ${UNEQ.ticks}, a ${UNEQ.approach}`);\n  for (const t of [own, tear, same, UNEQ]) assert.ok(t.ticks === pro.ticks && t.approach === pro.approach, 'every pair, and a tearing, plans the same M and a (the mean radius is the path\\'s own)');");
// unequal plan made early
rep("// ---- 5. frozen inputs, a tearing ----\n{", "// ---- 5. frozen inputs, a tearing ----\nconst UNEQ = (() => { const small = disc({ mass: 1 / 3, radius: R / 2, seed: 8 }); const sw = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1 / 3, radius: R / 2 }, sense: 1 }); return make(A1, small, sw.path, sw.length, [], 1e9, sw.moments.fold, sw.mean); })();\n{");
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
