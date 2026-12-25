/* A TEST DOOR into the sky, put in on a throwaway machine only (GitHub), never committed into the site: it goes to one world of one galaxy, stands the camera where that world's suns are low and going down, and holds the camera there. The clock, the light and the drawing are the site's own from then on.
     node Temp/SECOND-SUNS/page-door.cjs   (writes app/lib/backdrops/cyclical/page-door.ts and two lines of dive.ts; for page-evening.cjs) */
'use strict';
const fs = require('node:fs'), path = require('node:path'), DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
if (process.env.GITHUB_ACTIONS !== 'true') { console.error('page-door: only on a throwaway machine'); process.exit(2); }
fs.writeFileSync(path.join(DIR, 'page-door.ts'), `// @ts-nocheck
import { goTo, simTime } from '../starfieldplus/sim';
import { planetTurn, toPlanet } from '../starfieldplus/step-ground';
import { fibonacci } from '../starfieldplus/terrain/index';
import { placeOnOrbit } from '../starfieldplus/universe';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const up = (s, g) => (Math.asin(Math.max(-1, Math.min(1, dot(s, g)))) * 180) / Math.PI;
let stood = null, serial = -1, n = 0, dived = false, went = false;
export function pageDoor(state, values, env, dive) {
  const want = globalThis.__debaserStage;
  if (!want) return;
  const says = (globalThis.__debaserStageSays ??= {});
  n += 1; says.rung = state.rung; says.steps = n;
  if (!dived) { if (state.rung === 'cosmos' && n > 20) { dive(state, want.dot, values, env); dived = true; } return; }
  const galaxy = state.galaxy;
  if (state.rung !== 'galaxy' || galaxy === null) return;
  if (!went) { goTo(galaxy, want.sys, values, want.world); went = true; return; }
  says.arrive = galaxy.visit?.arrive ?? -1;
  const terrain = galaxy.visit?.terrain;
  if (!terrain) { if (galaxy.visit?.arrive >= 1) galaxy.visit.zoom *= 0.98; return; }
  const system = galaxy.systems[want.sys];
  const suns = () => {
    const now = simTime(galaxy), a = placeOnOrbit(system.planets[want.world], now, { x: 0, y: 0, z: 0 }), turn = planetTurn(terrain.face, galaxy, want.sys, want.world);
    return [{ x: 0, y: 0, z: 0 }, ...(system.companions ?? []).map((c) => placeOnOrbit(c.orbit, now, { x: 0, y: 0, z: 0 }))].map((s) => toPlanet(turn, ...unit([s.x - a.x, s.y - a.y, s.z - a.z])));
  };
  // (The world's time put on by so many seconds, its air left as it is.)
  const later = (sec) => { const air = galaxy.t + galaxy.heldT - galaxy.heldAir; galaxy.heldT -= sec; galaxy.t += sec; if (galaxy.simRate !== undefined) galaxy.simT += sec; galaxy.heldClock -= sec; galaxy.heldAir = galaxy.t + galaxy.heldT - air; };
  if (serial !== want.serial) {
    serial = want.serial;
    // The place, and the second of the next so many, where the suns stand nearest to what is asked, all of them going down.
    const pts = fibonacci(6000); let best = { off: 1e9 }, gone = 0;
    for (let sec = 0; sec <= want.within; sec += 2) {
      later(sec - gone); gone = sec;
      const now = suns(); later(0.05); const next = suns(); later(-0.05);
      for (let k = 0; k < 6000; k += 1) {
        const g = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; let off = Math.abs(g[1]) * 6;
        for (let i = 0; i < want.ups.length && off < best.off; i += 1) off += now[i] === undefined || up(next[i], g) >= up(now[i], g) ? 1e6 : Math.abs(up(now[i], g) - want.ups[i]);
        if (off < best.off) best = { off, sec, g };
      }
    }
    later(best.sec - gone);
    const s = suns()[want.toward], h = dot(s, best.g), t = unit(s.map((x, i) => (x - best.g[i] * h) * (want.away ? -1 : 1)));
    stood = { g: best.g, t }; says.off = best.off; says.name = system.name; terrain.sun = null; terrain.late = 0;
  }
  const c = terrain.c;
  c.g.set(stood.g); c.gAim.set(stood.g); c.t.set(stood.t); c.tAim.set(stood.t); c.lh = c.lhAim = Math.log(0.006); c.user = c.userAim = want.tilt;
  c.gVel.fill(0); c.tVel.fill(0); c.lhVel = c.userVel = 0; c.idle = -1e9; c.held = null;
  says.serial = serial; says.suns = suns().map((s) => up(s, stood.g)); says.world = simTime(galaxy);
}
`);
const f = path.join(DIR, 'dive.ts'); let t = fs.readFileSync(f, 'utf8'); const at = '  step: stepOmega,';
if (t.split(at).length !== 2) throw new Error('page-door: dive.ts is not as it was');
// (After all of dive.ts's own: put first, it changes the order the engine's files load in, and the sky's thread never starts.)
t = t.replace(/\r\n/g, '\n').replace(/((?:^import [^;]+;\n)+)(?![\s\S]*^import )/m, (all) => `${all}import { pageDoor } from './page-door';\n`);
if (t.split('./page-door').length !== 2) throw new Error('page-door: no place for the import');
t = t.replace(at, '  step: (state, values, env) => { stepOmega(state, values, env); pageDoor(state, values, env, dive); },');
fs.writeFileSync(f, t); console.log('the door is in');
