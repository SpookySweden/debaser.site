const fs=require('fs');const p='app/lib/backdrops/cyclical/tide.ts';let t=fs.readFileSync(p,'utf8');
const a=t.indexOf("      for (let step = 0; step < steps; step += 1) {");
const b=t.indexOf("  let bytes = 0;");
const body=`      for (let k = 0; k < K - 1; k += 1) {
        const n2 = segSteps[Math.floor(k / plan.sub)] / plan.sub;
        const f0 = keyF[k];
        const df = keyF[k + 1] - f0;
        const dt = (length * df) / n2;
        const hdt = 0.5 * dt;
        for (let step = 0; step < n2; step += 1) {
          for (let i = 0; i < m; i += 1) {
            vx[i] += hdt * ax[i];
            vy[i] += hdt * ay[i];
            vz[i] += hdt * az[i];
            x[i] += dt * vx[i];
            y[i] += dt * vy[i];
            z[i] += dt * vz[i];
          }
          visitor(f0 + (df * (step + 1)) / n2);
          accel();
          for (let i = 0; i < m; i += 1) {
            vx[i] += hdt * ax[i];
            vy[i] += hdt * ay[i];
            vz[i] += hdt * az[i];
          }
          if (step % 2 === 1) {
            // unwrap each one's turning about the heart (every second step: under a radian each while a star keeps near its circle;
            // a stretch has an even number of steps, so its last step is one of them and a key reads an unwrapped angle)
            for (let i = 0; i < m; i += 1) {
              const ang = Math.atan2(z[i], x[i]);
              let d = ang - last[i];
              if (d > Math.PI) d -= TAU;
              else if (d < -Math.PI) d += TAU;
              adv[i] += d;
              last[i] = ang;
            }
          }
          state.work += m;
          state.done += m;
          if (state.work >= slice) {
            state.work = 0;
            yield state.done;
          }
        }
        keep(k + 1);
      }
    }
  }
`;
t=t.slice(0,a)+body+t.slice(b);
t=t.replace("return { length, keys: K, rings: TIDE.rings,","return { length, keys: K, f: keyF, end: plan.end, rings: TIDE.rings,");
// runTide
t=t.replace(`export function runTide(a: TideDisc, b: TideDisc, path: TidePath, length: number, riders: readonly TideRider[] = []): Tide {
  const it = makeTide(a, b, path, length, 1e9, riders);`,`export function runTide(a: TideDisc, b: TideDisc, path: TidePath, length: number, plan: TidePlan, riders: readonly TideRider[] = []): Tide {
  const it = makeTide(a, b, path, length, plan, 1e9, riders);`);
// timeOf
const c=t.indexOf("function timeOf(");
const d=t.indexOf("/**\n * How far a still grain");
t=t.slice(0,c)+`/** The stretch moment \`f\` falls in: key \`k0\` and the weight \`w\` of key \`k0 + 1\`. Past the end the last key is held (never run on). */
function timeOf(tide: Tide, f: number): { k0: number; w: number } {
  const x = Math.min(tide.end, Math.max(0, Number.isFinite(f) ? f : 0));
  let lo = 0;
  let hi = tide.keys - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tide.f[mid] <= x) lo = mid;
    else hi = mid - 1;
  }
  return { k0: lo, w: Math.min(1, (x - tide.f[lo]) / (tide.f[lo + 1] - tide.f[lo])) };
}

`+t.slice(d);
// foldStart after riderAt
const e=t.indexOf("// ---------------------------------------------------------------------------------------------------------------------------\n// The default path.");
t=t.slice(0,e)+`/** A star's state where the tide stops (\`reliable\`), for THE FOLD to carry on from: its place in the disc's own frame (not turned back),
 * the same as polar about the heart (\`rho\`, \`angle\` unwrapped, \`y\`), and the rates of those three per unit of time. The rates are the
 * last two keys' difference (a stretch of a twelfth of an outer turn). A star thrown past the kept range is held at it, and so are its rates. */
export type FoldStart = { x: number; y: number; z: number; rho: number; angle: number; dRho: number; dAngle: number; dY: number };

/** Star \`star\` of disc \`disc\` at the moment \`reliable\` and the rates there (zeros for a disc with nothing kept). */
export function foldStart(tide: Tide, disc: 0 | 1, star: number, out: FoldStart = { x: 0, y: 0, z: 0, rho: 0, angle: 0, dRho: 0, dAngle: 0, dY: 0 }): FoldStart {
  const s = tide.sides[disc];
  out.x = out.y = out.z = out.rho = out.angle = out.dRho = out.dAngle = out.dY = 0;
  if (!s || star >= s.count || tide.keys < 2) return out;
  const track = star >= s.stars ? (s.stars > 0 ? TIDE.rings : 0) + (star - s.stars) : Math.floor(star / TIDE.round);
  const state = (key: number, at: number[]): void => {
    const tw = (key * s.tracks + track) * 3;
    const i = key * s.count + star;
    at[0] = s.twin[tw] + s.scale * s.dr[i];
    at[1] = s.theta0[star] + s.dpsi[i] + s.twin[tw + 1];
    at[2] = s.twin[tw + 2] + s.scale * s.dy[i];
  };
  const k1 = tide.keys - 1;
  const p = [0, 0, 0];
  const q = [0, 0, 0];
  state(k1 - 1, p);
  state(k1, q);
  const dt = (tide.f[k1] - tide.f[k1 - 1]) * tide.length;
  out.rho = q[0];
  out.angle = q[1];
  out.y = q[2];
  out.x = q[0] * Math.cos(q[1]);
  out.z = q[0] * Math.sin(q[1]);
  out.dRho = (q[0] - p[0]) / dt;
  out.dAngle = (q[1] - p[1]) / dt;
  out.dY = (q[2] - p[2]) / dt;
  return out;
}

`+t.slice(e);
fs.writeFileSync(p,t);
