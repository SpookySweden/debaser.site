import type { CardSaid, Shown } from './cloth-card';
import { DOTS, NUMBERS, PATCH, PATCHES, type ClothIndex, type StarTile, type Tile } from './cloth-file';
import type { ClothView, V3 } from './cloth-hand';
import { aboutWeights, BAYER, DEEP, depthOf, EVERY, FARTHEST, FIRST, GROUND, HIDDEN, inkScale, levelsNow, NEAREST, SCALE, SHINE, STAR_INKS, STEPS, SWAP, THICK, TONES, type LevelNow } from './cloth-laws';
import { PART } from './cloth-sight';

/**
 * THE APPROACH, laid by the graphics card's plain sums (WebGPU): the same picture as `cloth-card.ts`, about half its time on a small
 * card. A triangle has three corners and a card works out its whole piece at each of them; here a patch of 16 x 16 pieces works out
 * its 289 dots once, then adds each piece straight to the cells, in whole numbers, so that the order does not matter. Only the few
 * broad near leaves are still drawn as shapes (`bigs`). What covers what is made from every dot. In turn: cover, through, lay,
 * broad, cells, about, inks with the galaxies.
 */

/** The little of WebGPU that is used here (the language's own list of a browser's parts has it not yet). */
export type GpuBuffer = { destroy(): void; mapAsync(mode: number): Promise<void>; getMappedRange(): ArrayBuffer; unmap(): void };
type GpuTexture = { createView(): object; destroy(): void };
export type GpuPipeline = { getBindGroupLayout(n: number): object };
export type GpuPass = { setPipeline(p: GpuPipeline): void; setBindGroup(n: number, g: object): void; setVertexBuffer(n: number, b: GpuBuffer): void; dispatchWorkgroups(x: number, y?: number): void; dispatchWorkgroupsIndirect(b: GpuBuffer, at: number): void; draw(corners: number, many?: number, first?: number, from?: number): void; drawIndirect(b: GpuBuffer, at: number): void; end(): void };
type GpuEncoder = {
  clearBuffer(b: GpuBuffer): void;
  beginComputePass(how: object): GpuPass;
  beginRenderPass(how: object): GpuPass;
  copyTextureToTexture(from: object, to: object, size: number[]): void;
  copyTextureToBuffer(from: object, to: object, size: number[]): void;
  copyBufferToBuffer(from: GpuBuffer, at: number, to: GpuBuffer, into: number, bytes: number): void;
  resolveQuerySet(q: object, first: number, many: number, into: GpuBuffer, at: number): void;
  finish(): object;
};
export type GpuDevice = {
  queue: { writeBuffer(b: GpuBuffer, at: number, data: ArrayBufferView, from?: number, many?: number): void; submit(what: object[]): void; onSubmittedWorkDone(): Promise<void> };
  limits: { maxStorageBufferBindingSize: number; maxBufferSize: number };
  lost: Promise<{ reason: string; message: string }>;
  addEventListener(name: 'uncapturederror', heard: (e: { error: { message: string } }) => void): void;
  createBuffer(how: object): GpuBuffer;
  createTexture(how: object): GpuTexture;
  createShaderModule(how: object): object;
  createComputePipelineAsync(how: object): Promise<GpuPipeline>;
  createRenderPipelineAsync(how: object): Promise<GpuPipeline>;
  createBindGroup(how: object): object;
  createCommandEncoder(): GpuEncoder;
  createQuerySet(how: object): object;
  destroy(): void;
};
type GpuAdapter = { info?: { isFallbackAdapter?: boolean; vendor?: string; architecture?: string }; isFallbackAdapter?: boolean; features: { has(name: string): boolean }; limits: { maxStorageBufferBindingSize: number; maxBufferSize: number }; requestDevice(how: object): Promise<GpuDevice> };
export type GpuCanvas = { configure(how: object): void; getCurrentTexture(): GpuTexture };
export const BUFFER = { READ: 1, FROM: 4, TO: 8, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY: 512 } as const;
export const TEXTURE = { FROM: 1, TO: 2, LOOK: 4, DRAW: 16 } as const;

/** Nothing stands nearer than `NEAREST`, so the cover's first steps of distance are always empty: they are left out. */
const SKIP = 18;
const KEPT = STEPS - SKIP;
/** A cell of the cover is so many cells of the picture wide. */
const COARSER = 2;
/** Dots a tile, and eight-byte words: places, places in the coarser cloth, both speeds. */
const TILE = DOTS * DOTS;
const WORDS = TILE * 3;
const TILE_BYTES = WORDS * 8;
/** Broad leaves at most, and numbers a part or a tile of galaxies carries to the card. */
const BIGS = 200000;
const EACH = 12;
const STARS = 1024;
const STAR = 8;

const f = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));
const HEAD = `
struct U { turn: array<vec4f, 3>, lens: vec4f, size: vec2f, thick: vec2f, steps: vec2f, reach: f32, spare: f32, ink0: vec4f, ink1: vec4f, weights: array<vec4f, 4>, levels: array<vec4f, 15> };
@group(0) @binding(0) var<uniform> u: U;
const FIRST = ${f(FIRST)}; const LOG_EVERY = ${f(Math.log(EVERY))}; const LAST = ${f(STEPS - 1.001)}; const LOG4 = ${f(Math.log(4))}; const KEPT = ${KEPT}u; const SKIP = ${SKIP}u;
fn ease(x: f32) -> f32 { return x * x * (3.0 - 2.0 * x); }
fn stepOf(d: f32) -> f32 { return log(max(d, FIRST) / FIRST) / LOG_EVERY; }
fn farOf(z: f32) -> f32 { return FIRST * exp(z * LOG_EVERY); }
fn clamp01(x: f32) -> f32 { return clamp(x, 0.0, 1.0); }
`;
const COMES = `
fn comes(z0: f32, cell: vec2f) -> f32 {
  let z = clamp(z0, 0.0, LAST); let i = u32(z); if (i < SKIP) { return 1.0; }
  let at = vec2u(clamp(cell, vec2f(0.0), u.thick - 1.0)); let t = unpack2x16float(through[(at.y * u32(u.thick.x) + at.x) * KEPT + i - SKIP]); return mix(t.x, t.y, z - f32(i));
}`;
const BIG = 'struct Big { ends: vec4f, ends2: vec4f, what: vec4f, room: vec4f };';
/** Which side of a line, and whether within three corners. */
const WITHIN = `
fn edge(p: vec2f, a: vec2f, b: vec2f) -> f32 { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }
fn within(p: vec2f, a: vec2f, b: vec2f, c: vec2f) -> bool { let x = edge(p, a, b); let y = edge(p, b, c); let z = edge(p, c, a); return (x >= 0.0 && y >= 0.0 && z >= 0.0) || (x < 0.0 && y < 0.0 && z < 0.0); }`;

/** A patch: its dots, then its pieces, each laid as `cloth-card.ts` lays it. `cover`: only how thick, into its step of distance. */
const pieces = (cover: boolean) => `${HEAD}
struct Part { a: vec4f, b: vec4f, c: vec4f };
@group(0) @binding(1) var<storage, read> parts: array<Part>;
@group(0) @binding(2) var<storage, read> dots: array<vec2u>;
@group(0) @binding(3) var<storage, read_write> into: array<atomic<i32>>;
${cover ? '' : `${BIG}
@group(0) @binding(4) var<storage, read> through: array<u32>;
@group(0) @binding(5) var<storage, read_write> bigs: array<Big>;
@group(0) @binding(6) var<storage, read_write> args: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> spreads: array<f32>;
${COMES}
fn speed(v: u32) -> vec2f { return vec2f(f32(extractBits(i32(v), 0u, 8u)), f32(extractBits(i32(v), 8u, 8u))); }`}
/* of each dot: where on the picture, its step of distance (-1: beside or behind the eye), how much of it is there; and how far it has gone over into the finer cloth */
var<workgroup> D: array<vec4f, 289>; var<workgroup> G: array<f32, 289>;
fn lo(v: u32) -> f32 { return f32(extractBits(i32(v), 0u, 16u)); }
fn hi(v: u32) -> f32 { return f32(i32(v) >> 16u); }
fn place(k: u32, q: Part, side: u32) {
  let r = k / (side + 1u); let c = k % (side + 1u); let base = u32(q.a.x) + r * ${DOTS}u + c; let own = dots[base];
  let l = u32(q.c.x) * 3u; let A = u.levels[l]; let B = u.levels[l + 1u]; let C = u.levels[l + 2u];
  let stride = q.c.y; let row = min(q.a.z + f32(r) * stride, A.x - 1.0); let col = min(q.a.w + f32(c) * stride, A.y - 1.0); let row1 = min(row + stride, A.x - 1.0); let col1 = min(col + stride, A.y - 1.0);
  let turn = mat3x3f(u.turn[0].xyz, u.turn[1].xyz, u.turn[2].xyz);
  let to = q.b.xyz + turn * vec3f(lo(own.x), hi(own.x), lo(own.y)) * q.b.w; var glide = 1.0; var there = 1.0; var e = to;
  if (q.a.y < 0.5) {
    let old = dots[base + ${TILE}u]; let fro = q.b.xyz + turn * vec3f(lo(old.x), hi(old.x), lo(old.y)) * q.b.w; let d = u.lens.y - log(max(length(fro), ${f(NEAREST)}) / u.lens.x) / LOG4;
    glide = ease(clamp01((d - B.x) / (B.y - B.x))); there = clamp01((d - B.x) / ${f(SWAP)}); e = mix(fro, to, glide);
  }
  let gone = clamp01((u.lens.y - log(max(length(to), ${f(NEAREST)}) / u.lens.x) / LOG4 - B.z) / ${f(SWAP)});
  let dist = length(e); let near = u.lens.x / max(e.z, 0.02);
  let lit = clamp01(dist / ${f(NEAREST)} - 1.0) * clamp01((${f(FARTHEST)} - dist) / 2.0);
  let x = ${f(Math.PI / 3 / THICK)} * abs(row + 0.5 - A.x / 2.0) * A.z / (max(dist / u.lens.x, 1.0) * u.lens.z);
  let y0 = (row - (A.x - 1.0) / 2.0) * A.z; let y1 = (row1 - (A.x - 1.0) / 2.0) * A.z; let x0 = (col - (A.y - 1.0) / 2.0) * A.z; let x1 = (col1 - (A.y - 1.0) / 2.0) * A.z;
  var under = 0.0; if (y1 > y0 && x1 > x0) { under = max(0.0, min(y1, C.y) - max(y0, -C.y)) / (y1 - y0) * max(0.0, min(x1, C.x) - max(x0, -C.x)) / (x1 - x0); }
  let here = sqrt((1.0 + x * x) / (1.0 + x * x / ${f(DEEP * DEEP)})) * lit * near * near * (row1 - row) * (col1 - col) * (1.0 - under * gone) * there * A.w * q.c.z;
  D[k] = vec4f((e.xy * near * u.size.x + u.size * 0.5) * ${cover ? f(1 / COARSER) : '1.0'}, select(min(stepOf(dist), 60.0), -1.0, e.z < 0.3 * dist), here ${cover ? `* ${f(1 / COARSER ** 2)}` : ''}); G[k] = glide;
}
fn upTo(x: f32, h: f32) -> f32 { return clamp01(0.5 + 0.5 * x / h); }
fn one(x: f32, h: f32) -> f32 { return upTo(x + 0.5, h) - upTo(x - 0.5, h); }
/* how soft a piece's edge is, as a spread, and up to which length it is small (see cloth-card.ts) */
const SOFT = ${cover ? '0.01' : '0.005'}; const SMALL = ${cover ? '1.0' : '0.8'};
${cover ? `fn give(at: vec2i, m: f32, w: vec4f) { let n = (u32(at.y) * u32(u.thick.x) + u32(at.x)) * KEPT + u32(w.x) - SKIP; atomicAdd(&into[n], i32(m * w.y * 65536.0 + 0.5)); atomicAdd(&into[n + 1u], i32(m * w.z * 65536.0 + 0.5)); }`
  : `fn give(at: vec2i, m: f32, w: vec4f) { let n = (u32(at.y) * u32(u.size.x) + u32(at.x)) * 4u; atomicAdd(&into[n], i32(m * 65536.0 + 0.5)); atomicAdd(&into[n + 1u], i32(round(m * w.y * 1048576.0))); atomicAdd(&into[n + 2u], i32(round(m * w.z * 1048576.0))); atomicAdd(&into[n + 3u], i32(m * w.w * 16777216.0 + 0.5)); }`}
fn piece(k: u32, q: Part, side: u32) {
  let r = k / side; let c = k % side; let w1 = side + 1u; let i0 = r * w1 + c; let A = D[i0]; let B = D[i0 + 1u]; let Dd = D[i0 + w1]; let E = D[i0 + w1 + 1u];
  if (A.w <= 0.0 || min(min(A.z, B.z), min(Dd.z, E.z)) < 0.0) { return; }
  let size = ${cover ? 'u.thick' : 'u.size'}; let pa = A.xy; let pb = B.xy; let pd = Dd.xy; let pe = E.xy; let low = min(min(pa, pb), min(pd, pe)); let high = max(max(pa, pb), max(pd, pe));
  if (high.x < 0.0 || high.y < 0.0 || low.x >= size.x || low.y >= size.y) { return; }
  let z = clamp((A.z + B.z + Dd.z + E.z) * 0.25, 0.0, LAST); let mid = (pa + pb + pd + pe) * 0.25;
  let ab = pb - pa; let de = pe - pd; let ad = pd - pa; let be = pe - pb; let long2 = max(max(dot(ab, ab), dot(de, de)), max(dot(ad, ad), dot(be, be))); let L = sqrt(long2); var much = A.w;
  ${cover ? 'let fz = fract(z); let w = vec4f(floor(z), 1.0 - fz, fz, 0.0);' : `
  let t = comes(z, mid / size * u.thick); if (L < 10.0 && t * much / (0.1 + long2) < ${f(HIDDEN)}) { return; }
  let left = min(1.0, u.lens.x / farOf(A.z)); much *= left * left * t; let glide = G[i0];
  let base = u32(q.a.x) + r * ${DOTS}u + c; let sp = dots[base + ${TILE * 2}u]; let v = mix(speed(sp.y), speed(sp.x), glide) * u.steps.x; var h2 = vec2f(hi(dots[base + ${TILE}u].y), hi(dots[base].y)) * u.steps.y; h2 *= h2;
  let w = vec4f(0.0, v, 1.5 * dot(v, v) + mix(h2.x, h2.y, glide));`}
  let s1 = 0.5 * abs(ab.x * ad.y - ab.y * ad.x); let s2 = 0.5 * abs(be.x * de.y - be.y * de.x); let s = s1 + s2; let last = vec2i(size) - 1;
  let small = L <= SMALL;
  ${cover ? '{' : 'if (small || s < L * 1.2) {'}
    // Small: spread by the room it takes. Thin: a line down its longer way. Both by one loop over the cells they touch.
    var g: vec2f; var wid: f32; var slope = 0.0; var h: f32; var lying = true;
    if (small) { let hh = sqrt(3.0 * (SOFT + (ab * ab + ad * ad) / 12.0)); g = vec2f(mid.x - hh.x, mid.y); wid = 2.0 * hh.x; h = hh.y; }
    else {
      var n: vec2f; if (dot(ab, ab) + dot(de, de) >= dot(ad, ad) + dot(be, be)) { g = (pa + pd) * 0.5; n = (pb + pe) * 0.5; } else { g = (pa + pb) * 0.5; n = (pd + pe) * 0.5; }
      let run = n - g; lying = abs(run.x) >= abs(run.y); if (!lying) { g = g.yx; n = n.yx; } if (n.x < g.x) { let o = g; g = n; n = o; }
      wid = max(n.x - g.x, 0.25); slope = (n.y - g.y) / wid; let wide = s / wid; h = sqrt(3.0 * (SOFT + (slope * slope + wide * wide * 0.6) / 12.0));
    }
    let end = select(last.yx, last, lying); let dealt = much / wid; let x1 = min(i32(floor(g.x + wid)), end.x); var x = max(i32(floor(g.x)), 0) - 1; var y = 0; var y1 = -1; var v1 = 0.0; var along = 0.0;
    loop {
      if (y > y1) { x++; if (x > x1) { break; } let px = f32(x) + 0.5; along = dealt * max(0.0, min(px + 0.5, g.x + wid) - max(px - 0.5, g.x)); v1 = g.y + (px - g.x) * slope; y = max(i32(ceil(v1 - h - 1.0)), 0); y1 = min(i32(floor(v1 + h)), end.y); if (y > y1) { continue; } }
      let m1 = along * one(f32(y) + 0.5 - v1, h); if (m1 > 0.0) { give(select(vec2i(y, x), vec2i(x, y), lying), m1, w); } y++;
    }
  }${cover ? '' : ` else {
    // Broad: two flat halves, each with its own thickness; a half without room gives its matter to the other. Drawn afterwards.
    let one1 = s1 > 0.1; let two = s2 > 0.1; let half1 = select(1.0, select(0.0, 0.5, one1), two); let n = atomicAdd(&args[1], 1u);
    if (n < arrayLength(&bigs)) { bigs[n] = Big(vec4f(pa, pb), vec4f(pd, pe), vec4f(much * half1 / max(s1, 0.1), w.yzw), vec4f(low, high)); spreads[n] = much * (1.0 - half1) / max(s2, 0.1); }
  }`}
}
@compute @workgroup_size(256) fn main(@builtin(workgroup_id) id: vec3u, @builtin(local_invocation_index) k: u32) {
  let q = parts[id.x]; let side = u32(q.c.w); let many = (side + 1u) * (side + 1u);
  if (k < many) { place(k, q, side); } if (k + 256u < many) { place(k + 256u, q, side); }
  workgroupBarrier();
  if (k < side * side) { piece(k, q, side); }
}`;

/** What comes through to a step: all that lies nearer, but for its own and the one before; a thread's own gas is three cells of the cover a side, run together. */
const THROUGH = `${HEAD}
@group(0) @binding(1) var<storage, read> gas: array<i32>; @group(0) @binding(2) var<storage, read_write> through: array<u32>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let w = vec2i(u.thick); let p = vec2i(id.xy); if (p.x >= w.x || p.y >= w.y) { return; }
  var at: array<u32, 9>; for (var k = 0; k < 9; k++) { let q = clamp(p + vec2i(k % 3 - 1, k / 3 - 1), vec2i(0), w - 1); at[k] = u32(q.y * w.x + q.x) * KEPT; }
  let own = u32(p.y * w.x + p.x) * KEPT; var sum = 0.0; var was = 0.0; var t = 1.0;
  for (var s = 0u; s < KEPT; s++) { var g = 0; for (var k = 0; k < 9; k++) { g += gas[at[k] + s]; } sum += was; was = f32(g) / (9.0 * 65536.0); let next = exp(-sum); through[own + s] = pack2x16float(vec2f(t, next)); t = next; }
}`;
const BROAD = `${HEAD}${BIG}${WITHIN}
@group(0) @binding(1) var<storage, read> bigs: array<Big>; @group(0) @binding(2) var<storage, read> spreads: array<f32>;
struct O { @builtin(position) at: vec4f, @location(0) @interpolate(flat, either) n: u32 };
@vertex fn v(@builtin(vertex_index) k: u32, @builtin(instance_index) n: u32) -> O {
  if (n >= arrayLength(&bigs)) { return O(vec4f(2.0, 2.0, 2.0, 1.0), 0u); }
  let r = bigs[n].room; let p = select(r.xy, r.zw, vec2<bool>((k & 1u) == 1u, k > 1u)); return O(vec4f(p.x / u.size.x * 2.0 - 1.0, 1.0 - p.y / u.size.y * 2.0, 0.0, 1.0), n);
}
@fragment fn f(i: O) -> @location(0) vec4f { let b = bigs[i.n]; let p = i.at.xy; var m = 0.0; if (within(p, b.ends.xy, b.ends.zw, b.ends2.xy)) { m += b.what.x; } if (within(p, b.ends2.zw, b.ends.zw, b.ends2.xy)) { m += spreads[i.n]; } return m * vec4f(1.0, b.what.yzw); }`;
const CELLS = `${HEAD}
@group(0) @binding(1) var<storage, read> matter: array<vec4i>; @group(0) @binding(2) var broad: texture_2d<f32>; @group(0) @binding(3) var<storage, read_write> cells: array<vec2f>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let w = vec2u(u.size); if (id.x >= w.x || id.y >= w.y) { return; } let n = id.y * w.x + id.x;
  let m = vec4f(matter[n]) / vec4f(65536.0, 1048576.0, 1048576.0, 16777216.0) + textureLoad(broad, id.xy, 0); let x = m.x + 1e-9; let v = m.yz / x; cells[n] = vec2f(m.x, log2(max(0.0, m.w / x - 1.5 * dot(v, v)) + 1e-12));
}`;
const ABOUT = `${HEAD}
@group(0) @binding(1) var<storage, read> cells: array<vec2f>; @group(0) @binding(2) var<storage, read_write> about: array<f32>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let w = vec2i(u.size); let p = vec2i(id.xy); if (p.x >= w.x || p.y >= w.y) { return; } var s = 0.0; let r = i32(u.reach);
  for (var k = -r; k <= r; k++) { s += u.weights[abs(k) / 4][abs(k) % 4] * cells[p.y * w.x + clamp(p.x + k, 0, w.x - 1)].x; } about[p.y * w.x + p.x] = s;
}`;
const INK = `${HEAD}
@group(0) @binding(1) var<storage, read> cells: array<vec2f>; @group(0) @binding(2) var<storage, read> about: array<f32>;
const SCALE = array<vec3f, 7>(${SCALE.map((c) => `vec3f(${c.map(f).join(', ')})`).join(', ')}); const BAYER = array<f32, 16>(${BAYER.map(f).join(', ')});
@vertex fn v(@builtin(vertex_index) k: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32(k & 1u), f32(k >> 1u)) * 4.0 - 1.0, 0.0, 1.0); }
@fragment fn f(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let w = vec2i(u.size); let p = vec2i(at.xy); let n = p.y * w.x + p.x; var s = 0.0; let r = i32(u.reach); for (var k = -r; k <= r; k++) { s += u.weights[abs(k) / 4][abs(k) % 4] * about[clamp(p.y + k, 0, w.y - 1) * w.x + p.x]; }
  let q = cells[n]; let l = log2(q.x + 0.02); let ab = log2(s + 0.02); let t = clamp01((l - u.ink0.x) / (u.ink0.y - u.ink0.x)) * u.ink0.z; let fine = clamp01((l - ab) / 3.2); let warm = clamp01((q.y - u.ink0.w) / (u.ink1.x - u.ink0.w));
  let a = clamp01(0.2 * warm + 0.9 * pow(t, 1.55)) * 6.0; let i = min(5, i32(a)); var S = SCALE; var Y = BAYER; let col = mix(S[i], S[i + 1], a - f32(i));
  var part = min(1.0, 0.055 + 1.02 * pow(t, 1.6) + 0.3 * fine * (1.0 - t)); part = clamp01(floor(part * ${f(TONES)} + Y[(p.y & 3) * 4 + (p.x & 3)]) / ${f(TONES)}); let ground = vec3f(${GROUND.map(f).join(', ')});
  return vec4f(floor(ground + (col - ground) * part + 0.5) / 255.0, 1.0);
}`;
const GALAXIES = `${HEAD}
@group(0) @binding(1) var<storage, read> through: array<u32>;
${COMES}
const INKS = array<vec3f, 4>(${STAR_INKS.map((c) => `vec3f(${c.map(f).join(', ')})`).join(', ')});
struct O { @builtin(position) at: vec4f, @location(0) @interpolate(flat, either) ink: vec4f };
@vertex fn v(@location(0) to: vec4i, @location(1) fro: vec4i, @location(2) its: vec4f, @location(3) middle: vec4f, @location(4) range: vec4f) -> O {
  let none = O(vec4f(2.0, 2.0, 2.0, 1.0), vec4f(0.0)); let turn = mat3x3f(u.turn[0].xyz, u.turn[1].xyz, u.turn[2].xyz); let T = middle.xyz + turn * vec3f(to.xyz) * middle.w; let Q = middle.xyz + turn * vec3f(fro.xyz) * middle.w;
  let d = u.lens.y - log(max(length(Q), ${f(NEAREST)}) / u.lens.x) / LOG4; if (d <= max(3.0, range.x)) { return none; }
  let glide = ease(clamp01((d - range.x) / (range.y - range.x))); let gone = ease(clamp01((u.lens.y - log(max(length(T), ${f(NEAREST)}) / u.lens.x) / LOG4 - range.z) / 0.5));
  let e = mix(Q, T, glide); let dist = length(e); if (e.z <= 0.3 * dist) { return none; }
  let near = u.lens.x / max(e.z, 0.02); let left = min(1.0, u.lens.x / dist); var lit = clamp01(dist / ${f(NEAREST)} - 1.0) * clamp01((${f(FARTHEST)} - dist) / 2.0);
  lit *= clamp01((1.0 - its.z) * 8.0 + 0.5) * glide * (1.0 - step(0.00001, its.w) * gone) * min(${f(SHINE)}, pow(16.0, d - 4.0)) * ease(clamp01(d - 3.0)) * left * left * range.w;
  let at = floor(e.xy * near * u.size.x + u.size * 0.5); if (lit <= 0.0 || at.x < 0.0 || at.y < 0.0 || at.x >= u.size.x || at.y >= u.size.y) { return none; }
  lit = min(1.0, 0.055 * pow(max(its.x, 0.0001), -1.6)) * lit * comes(stepOf(dist), (at + 0.5) / u.size * u.thick); if (lit < 0.0015) { return none; }
  let old = 1.0 - clamp01(its.y / 0.9); var c = mix(INKS[2], INKS[3], (old - 0.7) / 0.3); if (old < 0.35) { c = mix(INKS[0], INKS[1], old / 0.35); } else if (old < 0.7) { c = mix(INKS[1], INKS[2], (old - 0.35) / 0.35); }
  let p = (at + 0.5) / u.size * 2.0 - 1.0; return O(vec4f(p.x, -p.y, 0.0, 1.0), vec4f(c / 255.0 * lit, 0.4 * lit));
}
@fragment fn f(i: O) -> @location(0) vec4f { return i.ink; }`;

type Galaxies = { buffer: GpuBuffer; count: number; mid: V3; step: number; level: number };
type Pipelines = { cover: GpuPipeline; through: GpuPipeline; lay: GpuPipeline; broad: GpuPipeline; cells: GpuPipeline; about: GpuPipeline; ink: GpuPipeline; galaxies: GpuPipeline };
type Sized = { cells: number; high: number; tw: number; th: number; gas: GpuBuffer; through: GpuBuffer; matter: GpuBuffer; cellsB: GpuBuffer; about: GpuBuffer; broad: GpuTexture; picture: GpuTexture; weights: number[] };
const PASSES = ['cover', 'through', 'lay', 'broad', 'cells', 'about', 'inks, galaxies'] as const;

/** The card by WebGPU, or why there is none. `force`: also one that only reckons it in software (a check's). */
export async function device(force: boolean): Promise<{ on: GpuDevice; clock: boolean }> {
  const gpu = (globalThis.navigator as unknown as { gpu?: { requestAdapter(how: object): Promise<GpuAdapter | null> } } | undefined)?.gpu;
  if (!gpu) throw new Error('no WebGPU');
  const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (adapter === null) throw new Error('no WebGPU card');
  if (!force && (adapter.info?.isFallbackAdapter ?? adapter.isFallbackAdapter ?? false)) throw new Error('WebGPU only in software');
  const clock = adapter.features.has('timestamp-query');
  const most = 512 << 20;
  const on = await adapter.requestDevice({ requiredFeatures: clock ? ['timestamp-query'] : [], requiredLimits: { maxStorageBufferBindingSize: Math.min(adapter.limits.maxStorageBufferBindingSize, most), maxBufferSize: Math.min(adapter.limits.maxBufferSize, most) } });
  return { on, clock };
}

export class ClothCompute {
  /** What each picture took the card, in ms, where the browser tells (`timed` switches it on). */
  timed = false;
  readonly took: number[] = [];
  private gone = false;
  private paper: GpuCanvas | null = null;
  private canvas: OffscreenCanvas | HTMLCanvasElement | null = null;
  private tiles: GpuBuffer | null = null;
  private sized: Sized | null = null;
  private groups: Record<keyof Pipelines, object> | null = null;
  private readonly galaxies = new Map<string, Galaxies>();
  private readonly fixed: { u: GpuBuffer; args: GpuBuffer; starParts: GpuBuffer; bigs: GpuBuffer; spreads: GpuBuffer };
  private parts: GpuBuffer;
  private carry = new Float32Array(8192 * EACH);
  private room_ = 8192;
  private readonly uniforms = new Float32Array(108);
  private readonly starCarry = new Float32Array(STARS * STAR);
  private readonly shown: Galaxies[] = [];
  private readonly many: number[] = [];
  private readonly middle = new Float64Array(3);
  private readonly packed = new Int16Array(TILE_BYTES / 2);
  private readonly packedBytes = new Int8Array(this.packed.buffer);
  private readonly begun = new Uint32Array([4, 0, 0, 0]);
  private readonly queries: { set: object; into: GpuBuffer } | null;
  private readonly spare: GpuBuffer[] = [];

  /** Throws where there is no such card. Nothing has touched a canvas by then: that is `onto`. */
  static async make(index: ClothIndex, force = false): Promise<ClothCompute> {
    const { on, clock } = await device(force);
    const mod = (label: string, code: string) => on.createShaderModule({ label, code });
    const sum = (label: string, code: string) => on.createComputePipelineAsync({ label, layout: 'auto', compute: { module: mod(label, code) } });
    const drawn = (label: string, code: string, format: string, blend: object | null, topology: string, buffers: object[] = []) => {
      const text = mod(label, code);
      return on.createRenderPipelineAsync({ label, layout: 'auto', vertex: { module: text, buffers }, fragment: { module: text, targets: [{ format, ...(blend ? { blend: { color: blend, alpha: blend } } : {}) }] }, primitive: { topology } });
    };
    const add = { srcFactor: 'one', dstFactor: 'one', operation: 'add' };
    const over = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' };
    const perStar = [['sint16x4', 0], ['sint16x4', 8], ['unorm16x4', 16]].map(([format, offset], shaderLocation) => ({ shaderLocation, offset, format }));
    const perTile = [3, 4].map((shaderLocation) => ({ shaderLocation, offset: (shaderLocation - 3) * 16, format: 'float32x4' }));
    const [cover, through, lay, broad, cells, about, ink, galaxies] = await Promise.all([
      sum('cover', pieces(true)), sum('through', THROUGH), sum('lay', pieces(false)), drawn('broad', BROAD, 'rgba16float', add, 'triangle-strip'), sum('cells', CELLS), sum('about', ABOUT), drawn('ink', INK, 'rgba8unorm', null, 'triangle-list'),
      drawn('galaxies', GALAXIES, 'rgba8unorm', over, 'point-list', [{ arrayStride: 24, attributes: perStar }, { arrayStride: STAR * 4, stepMode: 'instance', attributes: perTile }]),
    ]);
    return new ClothCompute(on, index, { cover, through, lay, broad, cells, about, ink, galaxies }, clock);
  }

  private constructor(private readonly on: GpuDevice, private readonly index: ClothIndex, private readonly pipelines: Pipelines, clock: boolean) {
    const B = BUFFER;
    this.fixed = { u: this.buffer(432, B.UNIFORM | B.TO), args: this.buffer(16, B.STORAGE | B.INDIRECT | B.TO), starParts: this.buffer(STARS * STAR * 4, B.VERTEX | B.TO), bigs: this.buffer(BIGS * 64, B.STORAGE), spreads: this.buffer(BIGS * 4, B.STORAGE) };
    this.parts = this.buffer(this.room_ * EACH * 4, B.STORAGE | B.TO);
    this.queries = clock ? { set: on.createQuerySet({ type: 'timestamp', count: PASSES.length * 2 }), into: this.buffer(PASSES.length * 16, B.QUERY | B.FROM) } : null;
    void on.lost.then(() => { this.gone = true; });
    // (A card that refuses something would show a wrong picture or none: as good as taken away.)
    on.addEventListener('uncapturederror', (e) => { if (!this.gone) console.warn(`THE APPROACH, the card: ${e.error.message.slice(0, 300)}`); this.gone = true; });
  }

  private buffer(size: number, usage: number): GpuBuffer { return this.on.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage }); }

  /** From now on it draws onto this canvas. */
  onto(canvas: OffscreenCanvas | HTMLCanvasElement): void {
    const paper = (canvas as unknown as { getContext(kind: string): GpuCanvas | null }).getContext('webgpu');
    if (paper === null) throw new Error('no WebGPU on a canvas');
    paper.configure({ device: this.on, format: 'rgba8unorm', usage: TEXTURE.DRAW | TEXTURE.TO, alphaMode: 'opaque' });
    this.paper = paper;
    this.canvas = canvas;
  }

  get lost(): boolean { return this.gone; }

  /** Room for so many tiles; what lay there before is gone. Says how many there are now. */
  room(tiles: number): number { this.tiles?.destroy(); this.tiles = null; this.held = 0; return this.grow(tiles); }
  private held = 0;
  /** Room for so many, and what lies there stays. */
  grow(tiles: number): number {
    const many = Math.min(tiles, Math.floor(Math.min(this.on.limits.maxStorageBufferBindingSize, this.on.limits.maxBufferSize) / TILE_BYTES));
    if (many <= this.held) return this.held;
    const old = this.tiles;
    const now = this.buffer(many * TILE_BYTES, BUFFER.STORAGE | BUFFER.TO | BUFFER.FROM);
    if (old !== null) {
      const e = this.on.createCommandEncoder();
      e.copyBufferToBuffer(old, 0, now, 0, this.held * TILE_BYTES);
      this.on.queue.submit([e.finish()]);
      old.destroy();
    }
    this.tiles = now;
    this.held = many;
    this.groups = null;
    return many;
  }

  /** A tile into its place. */
  put(slot: number, tile: Tile): void {
    if (this.tiles === null) return;
    const from = tile.numbers;
    const to = this.packed;
    const small = this.packedBytes;
    for (let n = 0, p = 0, t = 0, b = TILE * 16; n < TILE; n += 1, p += NUMBERS, t += 4, b += 8) {
      for (let c = 0; c < 4; c += 1) { to[t + c] = from[p + c]; to[TILE * 4 + t + c] = from[p + 8 + c]; small[b + c] = from[p + 4 + c]; small[b + 4 + c] = from[p + 12 + c]; }
    }
    this.on.queue.writeBuffer(this.tiles, slot * TILE_BYTES, to);
  }

  putStars(name: string, level: number, tile: StarTile): void {
    if (this.galaxies.has(name)) return;
    const from = tile.numbers;
    const out = new Int16Array(tile.count * 12);
    for (let n = 0; n < tile.count; n += 1) { const p = n * 10; const t = n * 12; for (let c = 0; c < 3; c += 1) { out[t + c] = from[p + c]; out[t + 4 + c] = from[p + 3 + c]; } for (let c = 0; c < 4; c += 1) out[t + 8 + c] = from[p + 6 + c]; }
    const buffer = this.buffer(out.byteLength, BUFFER.VERTEX | BUFFER.TO);
    this.on.queue.writeBuffer(buffer, 0, out);
    this.galaxies.set(name, { buffer, count: tile.count, mid: tile.mid, step: tile.step, level });
  }
  dropStars(name: string): void { this.galaxies.get(name)?.buffer.destroy(); this.galaxies.delete(name); }

  /** The picture's size, in cells. */
  size(cells: number, high: number): void {
    const was = this.sized;
    if (was?.cells === cells && was.high === high) return;
    if (was) for (const old of [was.gas, was.through, was.matter, was.cellsB, was.about, was.broad, was.picture]) old.destroy();
    const B = BUFFER;
    const T = TEXTURE;
    const tw = Math.ceil(cells / COARSER);
    const th = Math.ceil(high / COARSER);
    const texture = (format: string, usage: number) => this.on.createTexture({ size: [cells, high], format, usage });
    this.sized = {
      cells, high, tw, th, gas: this.buffer(tw * th * KEPT * 4 + 16, B.STORAGE | B.TO), through: this.buffer(tw * th * KEPT * 4, B.STORAGE), matter: this.buffer(cells * high * 16, B.STORAGE | B.TO), cellsB: this.buffer(cells * high * 8, B.STORAGE),
      about: this.buffer(cells * high * 4, B.STORAGE), broad: texture('rgba16float', T.DRAW | T.LOOK), picture: texture('rgba8unorm', T.DRAW | T.FROM), weights: aboutWeights(cells),
    };
    this.groups = null;
    if (this.canvas !== null) { this.canvas.width = cells; this.canvas.height = high; }
  }

  private bind(s: Sized, tiles: GpuBuffer): Record<keyof Pipelines, object> {
    const { u, args, bigs, spreads } = this.fixed;
    const group = (name: keyof Pipelines, ...what: (GpuBuffer | { view: object })[]) => this.on.createBindGroup({ layout: this.pipelines[name].getBindGroupLayout(0), entries: [u, ...what].map((x, binding) => ({ binding, resource: 'view' in x ? x.view : { buffer: x } })) });
    return {
      cover: group('cover', this.parts, tiles, s.gas), through: group('through', s.gas, s.through), lay: group('lay', this.parts, tiles, s.matter, s.through, bigs, args, spreads), broad: group('broad', bigs, spreads),
      cells: group('cells', s.matter, { view: s.broad.createView() }, s.cellsB), about: group('about', s.cellsB, s.about), ink: group('ink', s.cellsB, s.about), galaxies: group('galaxies', s.through),
    };
  }

  /** A place as the eye sees it, into `middle`. */
  private seen(view: ClothView, mid: V3): Float64Array {
    const { eye, r, d, a, wide } = view;
    const x = (mid[0] - eye[0]) / wide;
    const y = (mid[1] - eye[1]) / wide;
    const z = (mid[2] - eye[2]) / wide;
    const out = this.middle;
    out[0] = x * r[0] + y * r[1] + z * r[2];
    out[1] = x * d[0] + y * d[1] + z * d[2];
    out[2] = x * a[0] + y * a[1] + z * a[2];
    return out;
  }

  /**
   * A patch of this tile: -1 where none of it can give anything (too near, too far, not there yet at this depth, or wholly under the
   * next finer cloth: a fifth of them near the rope), 1 where all of it has gone over into its own places, else 0.
   */
  private stands(view: ClothView, l: LevelNow, depth: number, tile: Tile, parts: Float64Array, p: number): number {
    const b = (Math.floor(parts[p + 1] / PATCH) * PATCHES + Math.floor(parts[p + 2] / PATCH)) * 4;
    const { eye, wide, lens } = view;
    const s = tile.step;
    const off = Math.hypot(tile.mid[0] + tile.balls[b] * s - eye[0], tile.mid[1] + tile.balls[b + 1] * s - eye[1], tile.mid[2] + tile.balls[b + 2] * s - eye[2]) / wide;
    const reach = (tile.balls[b + 3] * s) / wide;
    if (off - reach >= FARTHEST || off + reach <= NEAREST) return -1;
    const deepest = depth - Math.log(Math.max(off - reach, NEAREST) / lens) / Math.log(4);
    if (deepest <= l.comes[0]) return -1;
    const least = depth - Math.log(Math.max(off + reach, NEAREST) / lens) / Math.log(4);
    if (l.holeX > 0 && least >= l.next + SWAP) {
      const side = parts[p + 4] * PATCH * l.gap;
      const y = (parts[p + 6] - (l.rows - 1) / 2) * l.gap;
      const x = (parts[p + 7] - (l.cols - 1) / 2) * l.gap;
      if (y >= -l.holeY && y + side <= l.holeY && x >= -l.holeX && x + side <= l.holeX) return -1;
    }
    return least >= l.comes[1] ? 1 : 0;
  }

  /** One picture: the parts `ClothSight` found. `middles`: where each part's tile lies (by slot). */
  draw(view: ClothView, parts: Float64Array, count: number, middles: readonly (Tile | null)[], stars: readonly Shown[] = [], show = true): CardSaid {
    const s = this.sized;
    if (s === null || this.tiles === null) throw new Error('no room made');
    const { r, d, a, wide, lens } = view;
    const queue = this.on.queue;
    const depth = depthOf(view);
    const levels = levelsNow(this.index, view, s.cells);
    const U = this.uniforms;
    U.fill(0);
    for (let c = 0; c < 3; c += 1) { U[c * 4] = r[c]; U[c * 4 + 1] = d[c]; U[c * 4 + 2] = a[c]; }
    U[12] = lens; U[13] = depth; U[14] = wide; U[16] = s.cells; U[17] = s.high; U[18] = s.tw; U[19] = s.th; U[20] = this.index.vs; U[21] = this.index.hs; U[22] = s.weights.length - 1;
    U.set(inkScale(view.ink), 24);
    U.set(s.weights, 32);
    for (let n = 0; n < levels.length; n += 1) { const l = levels[n]; const o = 48 + n * 12; U[o] = l.rows; U[o + 1] = l.cols; U[o + 2] = l.gap; U[o + 3] = l.weight; U[o + 4] = l.comes[0]; U[o + 5] = l.comes[1]; U[o + 6] = l.next; U[o + 8] = l.holeX; U[o + 9] = l.holeY; }
    queue.writeBuffer(this.fixed.u, 0, U);

    if (this.room_ < count) { this.room_ = count * 2; this.carry = new Float32Array(this.room_ * EACH); this.parts.destroy(); this.parts = this.buffer(this.room_ * EACH * 4, BUFFER.STORAGE | BUFFER.TO); this.groups = null; }
    const carry = this.carry;
    let at = 0;
    let pieces = 0;
    for (let n = 0; n < count; n += 1) {
      const p = n * PART;
      const tile = middles[parts[p]];
      if (!tile) continue;
      const side = parts[p + 10];
      const stands = side === PATCH ? this.stands(view, levels[parts[p + 3]], depth, tile, parts, p) : 0;
      if (stands < 0) continue;
      const mid = this.seen(view, tile.mid);
      const o = at * EACH;
      carry[o] = parts[p] * WORDS + parts[p + 1] * DOTS + parts[p + 2];
      carry[o + 1] = stands;
      carry[o + 2] = parts[p + 6];
      carry[o + 3] = parts[p + 7];
      carry[o + 4] = mid[0];
      carry[o + 5] = mid[1];
      carry[o + 6] = mid[2];
      carry[o + 7] = tile.step / wide;
      carry[o + 8] = parts[p + 3];
      carry[o + 9] = parts[p + 4];
      carry[o + 10] = parts[p + 5];
      carry[o + 11] = side;
      at += 1;
      pieces += side * side;
    }
    queue.writeBuffer(this.parts, 0, carry, 0, at * EACH);
    queue.writeBuffer(this.fixed.args, 0, this.begun);

    this.shown.length = 0;
    this.many.length = 0;
    let galaxies = 0;
    for (const [name, many, here] of stars) {
      const g = this.galaxies.get(name);
      if (!g || this.shown.length >= STARS) continue;
      const l = levels[g.level];
      const mid = this.seen(view, g.mid);
      const o = this.shown.length * STAR;
      const S = this.starCarry;
      S[o] = mid[0]; S[o + 1] = mid[1]; S[o + 2] = mid[2]; S[o + 3] = g.step / wide; S[o + 4] = l.comes[0]; S[o + 5] = l.comes[1]; S[o + 6] = l.next; S[o + 7] = here;
      this.shown.push(g);
      this.many.push(Math.min(many, g.count));
      galaxies += Math.min(many, g.count);
    }
    if (this.shown.length > 0) queue.writeBuffer(this.fixed.starParts, 0, this.starCarry, 0, this.shown.length * STAR);

    this.groups ??= this.bind(s, this.tiles);
    const groups = this.groups;
    const P = this.pipelines;
    const e = this.on.createCommandEncoder();
    const clock = this.timed ? this.queries : null;
    const stamp = (n: number) => (clock === null ? {} : { timestampWrites: { querySet: clock.set, beginningOfPassWriteIndex: n * 2, endOfPassWriteIndex: n * 2 + 1 } });
    const go = (n: number, name: keyof Pipelines, x: number, y = 1) => { const c = e.beginComputePass(stamp(n)); c.setPipeline(P[name]); c.setBindGroup(0, groups[name]); c.dispatchWorkgroups(x, y); c.end(); };
    e.clearBuffer(s.gas);
    e.clearBuffer(s.matter);
    go(0, 'cover', at);
    go(1, 'through', Math.ceil(s.tw / 8), Math.ceil(s.th / 8));
    go(2, 'lay', at);
    let c = e.beginRenderPass({ colorAttachments: [{ view: s.broad.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }], ...stamp(3) });
    c.setPipeline(P.broad);
    c.setBindGroup(0, groups.broad);
    c.drawIndirect(this.fixed.args, 0);
    c.end();
    go(4, 'cells', Math.ceil(s.cells / 8), Math.ceil(s.high / 8));
    go(5, 'about', Math.ceil(s.cells / 8), Math.ceil(s.high / 8));
    c = e.beginRenderPass({ colorAttachments: [{ view: s.picture.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }], ...stamp(6) });
    c.setPipeline(P.ink);
    c.setBindGroup(0, groups.ink);
    c.draw(3);
    if (this.shown.length > 0) {
      c.setPipeline(P.galaxies);
      c.setBindGroup(0, groups.galaxies);
      c.setVertexBuffer(1, this.fixed.starParts);
      for (let n = 0; n < this.shown.length; n += 1) { c.setVertexBuffer(0, this.shown[n].buffer); c.draw(this.many[n], 1, 0, n); }
    }
    c.end();
    if (show && this.paper !== null) e.copyTextureToTexture({ texture: s.picture }, { texture: this.paper.getCurrentTexture() }, [s.cells, s.high]);
    let told: GpuBuffer | null = null;
    if (clock !== null) {
      e.resolveQuerySet(clock.set, 0, PASSES.length * 2, clock.into, 0);
      told = this.spare.pop() ?? this.buffer(PASSES.length * 16, BUFFER.TO | BUFFER.READ);
      e.copyBufferToBuffer(clock.into, 0, told, 0, PASSES.length * 16);
    }
    queue.submit([e.finish()]);
    if (told !== null) this.hear(told);
    return { parts: at, pieces, galaxies };
  }

  /** The last picture's times, pass by pass (a bench's). */
  passes: [string, number][] = [];
  private hear(told: GpuBuffer): void {
    told.mapAsync(BUFFER.READ).then(() => {
      const t = new BigUint64Array(told.getMappedRange());
      const ms = (from: number, to: number) => Number(t[to] - t[from]) / 1e6;
      this.took.push(ms(0, PASSES.length * 2 - 1));
      this.passes = PASSES.map((name, n) => [name, ms(n * 2, n * 2 + 1)]);
      told.unmap();
      this.spare.push(told);
    }).catch(() => { /* the card is gone: `lost` says so */ });
  }

  /** The last picture, four numbers a cell, from the top (checks and stills). */
  async read(): Promise<Uint8Array> {
    const s = this.sized;
    if (s === null) return new Uint8Array(0);
    const row = Math.ceil((s.cells * 4) / 256) * 256;
    const buffer = this.buffer(row * s.high, BUFFER.TO | BUFFER.READ);
    const e = this.on.createCommandEncoder();
    e.copyTextureToBuffer({ texture: s.picture }, { buffer, bytesPerRow: row }, [s.cells, s.high]);
    this.on.queue.submit([e.finish()]);
    await buffer.mapAsync(BUFFER.READ);
    const from = new Uint8Array(buffer.getMappedRange());
    const out = new Uint8Array(s.cells * s.high * 4);
    for (let y = 0; y < s.high; y += 1) out.set(from.subarray(y * row, y * row + s.cells * 4), y * s.cells * 4);
    buffer.destroy();
    return out;
  }

  /** Until the card has done the last picture. */
  done(): Promise<void> { return this.on.queue.onSubmittedWorkDone(); }
  /** Until the card has done what was asked. */
  finish(): Promise<void> { return this.on.queue.onSubmittedWorkDone(); }

  dispose(): void { this.gone = true; this.on.destroy(); }
}
