// UV1a: the deep view (drawDeep, the web lifted) is told a fast pan too: the camera's step over the map, times the cells a unit at the
// zoom it reads (placeDots' own scale), at a height that nearly holds. LAST_PAN keeps which drawing made the last frame, so the flat
// view's scale is never compared with the deep view's height.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sim.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep("import { heightOf, LIFT, liftsOf, newLifted, openAt, pickDot, placeDots, refocus, webLiftAt, zoomOf, type LiftView } from './lift';",
  "import { baseOf, heightOf, LIFT, liftsOf, newLifted, openAt, pickDot, placeDots, refocus, webLiftAt, zoomOf, type LiftView } from './lift';");
rep(`  const pan = LAST_PAN.get(pixels) ?? { s: NaN, ox: 0, oy: 0 };
  crowd.moving = Math.abs(s - pan.s) <= s * 1e-3 && Math.max(Math.abs(ox - pan.ox), Math.abs(oy - pan.oy)) >= STAMP_LOOK.pan;
  pan.s = s;
  pan.ox = ox;
  pan.oy = oy;
  LAST_PAN.set(pixels, pan);
`, `  crowd.moving = pannedFast(pixels, false, s, ox, oy, 1);
`);
rep(`/** Where the web stood last frame in each picture drawn into (UV1a: a fast pan draws plain ovals). */
const LAST_PAN = new WeakMap<Uint32Array, { s: number; ox: number; oy: number }>();
`, `/** Where the web stood last frame in each picture drawn into (UV1a: a fast pan draws plain ovals). */
const LAST_PAN = new WeakMap<Uint32Array, { deep: boolean; s: number; ox: number; oy: number }>();
/**
 * Whether the web has panned fast since the last frame drawn into \`pixels\`: by the same drawing (\`deep\`), at a size \`s\` that nearly
 * holds (a zoom is not a pan), its place (\`ox\`, \`oy\`, times \`cells\` a unit) moved at least STAMP_LOOK.pan cells.
 */
function pannedFast(pixels: Uint32Array, deep: boolean, s: number, ox: number, oy: number, cells: number): boolean {
  const pan = LAST_PAN.get(pixels);
  let dx = pan === undefined ? 0 : Math.abs(ox - pan.ox);
  let dy = pan === undefined ? 0 : Math.abs(oy - pan.oy);
  if (deep) {
    // (The deep view's place goes round the map: the short way.)
    dx = Math.min(dx, Math.abs(W - dx));
    dy = Math.min(dy, Math.abs(H - dy));
  }
  const fast = pan !== undefined && pan.deep === deep && Math.abs(s - pan.s) <= Math.abs(s) * 1e-3 && Math.max(dx, dy) * cells >= STAMP_LOOK.pan;
  LAST_PAN.set(pixels, { deep, s, ox, oy });
  return fast;
}
`);
rep(`  crowd.n = 0;
  crowd.moving = false;
  crowd.stood = -1;`, `  crowd.n = 0;
  crowd.moving = pannedFast(pixels, true, view.height, view.x, view.y, baseOf(w, h) * view.seen * (view.k ?? 1));
  crowd.stood = -1;`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
