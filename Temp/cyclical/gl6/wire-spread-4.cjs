const fs = require('fs');
function edit(f, pairs) {
  const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(`${f}: ${a.slice(0, 80)}`); s = s.replace(a, () => b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
}
const D = 'app/lib/backdrops/cyclical/';
edit(D + 'websky.ts', [
  ['export type SkyWeb = { readonly w: number; readonly h: number; readonly x: number; readonly y: number; readonly height: number };',
   '/** `k`: GL6b\'s spread, the web\'s places drawn that much further apart (`spreadAt`); 1 when left out. */\nexport type SkyWeb = { readonly w: number; readonly h: number; readonly x: number; readonly y: number; readonly height: number; readonly k?: number };'],
  ['  const scale = base / camera.focal;', '  const scale = (base * (web.k ?? 1)) / camera.focal;'],
]);
edit(D + 'dive.ts', [
  ["import { heartShareAt } from './cosmology';", "import { heartShareAt, spreadAt } from './cosmology';"],
  ['height: heightOf(cam.z, cam.lift ?? liftsOf(cosmos.cycle).lift[dot] ?? 0) };', 'height: heightOf(cam.z, cam.lift ?? liftsOf(cosmos.cycle).lift[dot] ?? 0), k: spreadAt(cosmos.rails.f) };'],
]);
edit(D + 'sim.ts', [['  const per = Math.max(env.w / W, env.h / H) * t.z;', '  const per = Math.max(env.w / W, env.h / H) * t.z * spreadOf(state);']]);
console.log('ok');
