import { COMING } from './hearth-coming-kernel';
import type { Dress, Heart } from './hearth';
import type { Camera } from './universe';

/**
 * HEARTH's disc WHILE IT COMES, over what is left of the galaxy one flew in: four cells at a time in a small kernel. Those pictures have both views to draw, and what the disc took went by the window's cells: on a wide
 * one it was a quarter more than there was time for. With no kernel to be had `drawDisc` (`hearth.ts`) draws it itself, the same but for a shade here and there; whole, it always does.
 */
type Kernel = { readonly memory: WebAssembly.Memory; make(n: number, cells: number): number; dress(): number; picture(): number; draw(w: number, h: number, n: number): void };
/** The switch: false, and it is never asked; and which way it was drawn last (the checks). */
export const KERNEL = { on: true, last: '' };
let kernel: Kernel | null | undefined;
/** Its rooms: the numbers, the heart's table, the pattern, the dress, the picture; and what was put there last. */
type Rooms = { n: number; cells: number; numbers: Float64Array; table: Float32Array; step: Float32Array; dress: Uint32Array; picture: Uint32Array; heart: Float32Array | null };
let rooms: Rooms | null = null;
const [HEARTS, LEVELS, PLACES] = [1024, 512, 16];

function kernelNow(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    const bytes = Uint8Array.from(atob(COMING), (c) => c.charCodeAt(0));
    kernel = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Kernel;
  } catch {
    // (No WebAssembly here, or none that takes four at a time.)
    kernel = null;
  }
  return kernel;
}
function roomsFor(k: Kernel, n: number, cells: number, pattern: Float32Array): Rooms | null {
  if (rooms !== null && rooms.n === n && rooms.cells === cells) return rooms;
  const at = k.make(n, cells);
  if (at === 0) return null;
  const { buffer } = k.memory;
  const [table, step] = [at + 64 * 8, at + 64 * 8 + HEARTS * 16];
  rooms = { n, cells, numbers: new Float64Array(buffer, at, 64), table: new Float32Array(buffer, table, HEARTS * 4), step: new Float32Array(buffer, step, LEVELS * PLACES), dress: new Uint32Array(buffer, k.dress(), n * n), picture: new Uint32Array(buffer, k.picture(), cells), heart: null };
  // (The page's pattern has a place's levels together; here a level's places are, four beside each other.)
  for (let q = 0; q < PLACES; q += 1) for (let level = 0; level < LEVELS; level += 1) rooms.step[level * PLACES + q] = pattern[q * LEVELS + level];
  return rooms;
}
/** Draws it (with no dress, a giant's glow alone); whether it did. `box`: how wide the dress is, in the galaxy's radii; `edge`: how far out the disc goes, squared. */
export function drawComing(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, d: Dress | null, heart: Heart | null, by: number, ground: number, pattern: Float32Array, box: number, edge: number): boolean {
  KERNEL.last = 'plain';
  const k = KERNEL.on ? kernelNow() : null;
  if (k === null) return false;
  const n = d === null ? 2 : d.n;
  const r = roomsFor(k, n, w * h, pattern);
  if (r === null) return false;
  if (heart !== null && r.heart !== heart.a) {
    for (let i = 0; i < HEARTS; i += 1) for (let c = 0; c < 3; c += 1) r.table[i * 4 + c] = heart.a[i * 3 + c];
    r.heart = heart.a;
  }
  const inv = 1 / camera.focal;
  r.numbers.set([
    camera.x / unit, camera.y / unit, camera.z / unit, camera.fx, camera.fy, camera.fz, camera.rx * inv, camera.ry * inv, camera.rz * inv, camera.ux * inv, camera.uy * inv, camera.uz * inv,
    heart === null ? 0 : heart.flat, heart === null ? 1 : heart.reach, by, ground, box, d === null ? 0 : edge,
  ]);
  if (d !== null) r.dress.set(d.cells);
  r.picture.set(pixels);
  k.draw(w, h, n);
  pixels.set(r.picture);
  KERNEL.last = 'kernel';
  return true;
}
