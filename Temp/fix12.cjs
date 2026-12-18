const fs=require('fs');let f='app/lib/backdrops/cyclical/tide.ts';
let s=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
function rep(a,b){ if(s.split(a).length!==2) throw new Error('nu '+a.slice(0,50)); s=s.replace(a,()=>b); }
rep("  const meanR = (a.radius + b.radius) / 2;","  const meanR = ((a.radius || b.radius) + (b.radius || a.radius)) / 2; // a hole (radius 0) takes its partner's, as the softening does");
fs.writeFileSync(f,s.replace(/\n/g,'\r\n'));
f='Temp/check-cyclical-tide.cjs';
s=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
rep("      const eAll = Math.hypot(e1, e2, e3) / vOuter;","      const eAll = Math.hypot(e1, e2, e3) / vOuter;\n      // is the witness itself steady? the slope from the last three keys against the one from the last four\n      const s4 = ch.map((g) => (11 * g(fl) - 18 * g(fl - 1) + 9 * g(fl - 2) - 2 * g(fl - 3)) / (6 * h1) / SW.length);\n      const w1 = sl[0] - s4[0];\n      const w2 = (sl[1] - s4[1]) * rt;\n      const w3 = sl[2] - s4[2];\n      const steady = Math.hypot(w1, w2, w3) / vOuter < 0.1;");
rep("if (tr >= 12) errs.push(eAll); // the rings the parabola can follow: radius 0.6 R and out (an inner ring turns more than a radian between two keys of the finer run)","if (tr >= 12 && steady) errs.push(eAll); // the stars the witness can follow: radius 0.6 R and out, and its own three-key and four-key slopes agree within a tenth");
rep("rings 12 to 23 (${errs.length} stars)","rings 12 to 23 where the witness is steady (${errs.length} of ${errsAll.filter((_, k) => true).length} stars measured)");
fs.writeFileSync(f,s.replace(/\n/g,'\r\n'));
