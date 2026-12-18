const fs = require('fs');
function edit(f, pairs) {
  const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b, want = 1] of pairs) { const c = s.split(a).length - 1; if (c !== want) throw new Error(`${f} want ${want} got ${c}: ${a.slice(0, 90)}`); s = s.split(a).join(b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
}
edit('app/lib/backdrops/cyclical/lift.ts', [
  ['export type LiftView = { readonly w: number; readonly h: number; readonly x: number; readonly y: number; readonly height: number; readonly seen: number };',
   '/** `k`: GL6b\'s spread (`spreadAt`), the places drawn that much further apart, the sizes (`zoom`) not; 1 when left out. */\nexport type LiftView = { readonly w: number; readonly h: number; readonly x: number; readonly y: number; readonly height: number; readonly seen: number; readonly k?: number };'],
  ['  const { w, h, height, seen } = view;\n  const base = baseOf(w, h);\n  const open = openAt(height);', '  const { w, h, height, seen } = view;\n  const base = baseOf(w, h);\n  const spread = view.k ?? 1;\n  const open = openAt(height);'],
  ['    const x = w / 2 + dx * base * zoom;', '    const x = w / 2 + dx * base * zoom * spread;'],
  ['    const y = h / 2 + dy * base * zoom;', '    const y = h / 2 + dy * base * zoom * spread;'],
]);
edit('app/lib/backdrops/cyclical/sim.ts', [
  ['const liftView = (w: number, h: number, cam: Cam, seen = cam.z): LiftView => ({ w, h, x: cam.x, y: cam.y, height: heightOf(cam.z, cam.lift ?? 0), seen });',
   'const liftView = (w: number, h: number, cam: Cam, seen = cam.z, k = 1): LiftView => ({ w, h, x: cam.x, y: cam.y, height: heightOf(cam.z, cam.lift ?? 0), seen, k });'],
  ['liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen)', 'liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k)', 2],
  ['placeDots(placed, state.cycle, rails, liftView(env.w, env.h, t), 0);', 'placeDots(placed, state.cycle, rails, liftView(env.w, env.h, t, t.z, spreadOf(state)), 0);'],
  ['liftView(env.w, env.h, state.root.cam), MARGIN)', 'liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state)), MARGIN)', 2],
]);
console.log('ok');
