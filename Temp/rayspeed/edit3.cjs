const fs=require('fs');
let s=fs.readFileSync('Temp/terrain/mutate-raycast.cjs','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('const PLANTS = [');
const b=s.indexOf('];\n',a)+3;
const P=`const PLANTS = [
  { name: "the skyline taken where the ground starts, not its farthest reach (TERRAIN T5c)", from: 'const lo = yb < keyStart ? yb : keyStart;', to: 'const lo = keyStart;' },
  { name: 'the skyline a part of a row low (TERRAIN T5c)', from: '? (Math.max(-TAN_HALF, Math.min(TAN_HALF, topKey)) * alen) / k : Infinity', to: '? (Math.max(-TAN_HALF, Math.min(TAN_HALF, topKey)) * alen) / k + 0.02 : Infinity' },
  { name: 'no y-buffer (every far point repaints from the nearest row: far overwrites near)', from: '          if (far > 0 ? key > yb : key < yb) {', to: '          ri = far > 0 ? 0 : rows - 1;\n          if (true) {' },
  { name: "curvature's sign flipped (the walk circles from the far side)", from: 'const ix = ccx / m;\n      const iy = ccy / m;\n      const iz = ccz / m;', to: 'const ix = -ccx / m;\n      const iy = -ccy / m;\n      const iz = -ccz / m;' },
  { name: 'heights ignored', from: '\n          h = heightAt(qx, qy, qz, fp) || 0;', to: '\n          h = (heightAt(qx, qy, qz, fp), 0);' },
  { name: 'columns taken as vertical planes (tilt dropped)', from: '    let nx = eay * dz - eaz * dy;\n    let ny = eaz * dx - eax * dz;\n    let nz = eax * dy - eay * dx;', to: '    let nx = cy * eaz - cz * eay;\n    let ny = cz * eax - cx * eaz;\n    let nz = cx * eay - cy * eax;' },
  { name: 'no interpolation (stairs: a row takes the nearer march point)', from: 'let mu = den !== 0 ? -(prevA * rb - prevB * alen) / den : 0;', to: 'let mu = 0;' },
  { name: 'fixed steps', from: 'let nt = tau + fp * invRho;', to: 'let nt = tau + 0.02 * invRho;' },
  { name: 'fp stepped (rounded to a power of two)', from: '          fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);\n          if (fp < FP_MIN) fp = FP_MIN;', to: '          fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);\n          if (fp < FP_MIN) fp = FP_MIN;\n          fp = Math.pow(2, Math.round(Math.log2(fp)));' },
  { name: 'hit flag inverted for misses', from: '      hit[idx] = 0;\n      ogx[idx] = gxx;', to: '      hit[idx] = 1;\n      ogx[idx] = gxx;' },
  { name: 'gap wrong (height over the middle, not over the ground)', from: '      let gap = ml - 1;', to: '      let gap = ml;' },
  { name: 'an input mutated', from: '  const cols = us.length;', to: '  (us as number[])[0] = us[0];\n  const cols = us.length;' },
  { name: 'Math.random', from: '    const u = us[c];', to: '    const u = us[c] + Math.random() * 0;' },
  { name: 'no landing on the horizon', from: 'if (tau < thT && nt > thT) {\n            nt = thT;\n            exact = true;\n          }', to: '' },
  { name: 'the tallest ground ignored (no walk past the horizon)', from: 'Math.min(Math.PI, thT + Math.acos(Math.min(1, rho / rhoE)))', to: 'thT' },
  { name: 'the second side never walked (a camera looking down loses rows)', from: 'if (far > 0 ? psiMax < psiB0 - SKIP_MARGIN : psiMin > psiB0 + SKIP_MARGIN) continue;', to: 'if (side === 1) continue;' },
  { name: 'far is always up the screen', from: 'const far = a0 * bT - b0 * aT >= 0 ? 1 : -1;', to: 'const far = 1;' },
  // RAYSPEED's own shortcuts:
  { name: "RAYSPEED: the rotation recurrence's sine dropped (the points stand still between anchors)", from: 'CS[1] = d * (1 - d2 * (1 / 6 - d2 * (1 / 120 - d2 * (1 / 5040 - d2 / 362880))));', to: 'CS[1] = 0;' },
  { name: "RAYSPEED: a tangent compared past a quarter turn (no turn count: a point behind the camera reads as ahead)", from: 'key = wind > 0 ? Infinity : wind < 0 ? -Infinity : pa > 0 ? pb / pa : pb >= 0 ? Infinity : -Infinity;', to: 'key = pb / pa;' },
  { name: "RAYSPEED: the distance's sqrt dropped where it matters (fp from the squared distance)", from: '          fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);', to: '          fp = kp * (rax * rax + ray * ray + raz * raz);' },
  { name: "RAYSPEED: a turn about the camera counted the wrong way", from: 'if (pb < 0 && prevA * pb - prevB * pa > 0) wind++;', to: 'if (pb < 0 && prevA * pb - prevB * pa > 0) wind--;' },
  { name: "RAYSPEED: the horizon's cos and sin taken from the wrong complement (sin = cos)", from: 'const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));', to: 'const sinT = cosT;' },
  { name: "RAYSPEED: the first point's height shared between sides wrongly (the second side reads a stale zero)", from: 'let h = h0;', to: 'let h = side === 0 ? h0 : 0;' },
  // Equivalent mutant, tried and dropped (it stays green by design: the series is exact to 1e-12, so an unanchored recurrence drifts under 1e-10 in 4000 steps):
  // from: 'let exact = (guard & RE_ANCHOR) === 0;'  to: 'let exact = false;'
];
`;
const P2 = P.replace(/\n(?!  \{|  \/\/|\];|$)/g, '\\n');
s = s.slice(0, a) + P2 + s.slice(b);
fs.writeFileSync('Temp/terrain/mutate-raycast.cjs',s);
