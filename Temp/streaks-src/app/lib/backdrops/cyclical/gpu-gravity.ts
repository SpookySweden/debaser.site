/**
 * CYCLICAL OMEGA's live gravity on the graphics card (SPEC-starfield-3.md, SANDBOX; the GRAVITY lane, push 3).
 *
 * The same `Gravity` shape as the CPU paths (nbody.ts, octree.ts), so SANDBOX swaps them freely. Built on three's own
 * `GPUComputationRenderer` (three/examples/jsm/misc), after three.js's "GPGPU protoplanet" example: the bodies live in
 * float textures, one texel each, and every step is a few full-screen passes on a hidden WebGL2 canvas (an
 * OffscreenCanvas, so it also runs in a worker):
 *   P = x, y, z, mass   V = vx, vy, vz, radius   A = ax, ay, az, kind (negative: merged away, see DEAD below)
 *   drift (P), kick half (V), all-pairs pull (A), kick half (V), then, with merges on, who-eats-whom (E) and the merge
 *   itself (P, V, A): the same leapfrog, softening, merge rule and kinds as nbody.ts, in float32 instead of float64.
 *
 * READBACK, exactly one frame late: each `advance` first collects what the last one computed (the read was started
 * after that frame's passes, into a pixel buffer, so by now it is usually done: no stall), then runs this frame's
 * passes and starts their read. So `world` and `positions()` show the bodies as they were after the previous frame.
 * An edit (`add`, `remove`, `set`), `snapshot` or the merge clean-up first collects the read in flight, so the CPU copy
 * is exactly the card's state; the change is uploaded before the next step. While paused, keep calling `advance` (a
 * speed of 0 steps nothing but still collects the last frame and its merge events). Positions go to the card less an origin
 * (the centre of mass at upload, in float64 on the CPU) so float32 keeps its precision far from (0, 0, 0).
 *
 * MERGES on the card, in parallel and conserving mass and momentum exactly: each body finds its eater (the heaviest
 * touching body heavier than it; a tie: the older), and a body is eaten only if its eater is not itself being eaten
 * this step. So in a chain (A eats B while B eats C) C waits, and merges the next step only if it still touches: one of
 * the CPU's own outcomes (nbody.ts takes the touching pairs in sweep order, so laid out A, B, C it does the same, and
 * laid out C, B, A it gives A all three). A body that eats gathers everything whose eater it is (centre of
 * mass, momentum, size by volume, a hole stays a hole, as nbody.ts's merge). Simplification: only the eater's own pull
 * is worked out again after a merge; the others keep theirs for the next half kick (the eaten mass sits within one
 * radius of where it was).
 *
 * FALLBACK: `probe()` (WebGL2 with float colour buffers) false, or the card refusing to start, gives the CPU path
 * (all pairs, Barnes-Hut past 1,024 bodies) on the same world, `path` 'pairs' and `reason` saying why. A lost context
 * later falls back the same way, from the last frame read back, its clock put back to that frame (the frame in flight
 * is dropped, and the CPU works it again). `dispose` lets go of the context at once (browsers keep only about 16).
 *
 * Rewind: on this path take snapshots through `gravity.snapshot()` / `gravity.restore()`, not `ringTick(ring, world)`
 * straight on the world (that would skip collecting the frame in flight).
 */
import { ClampToEdgeWrapping, FloatType, NearestFilter, WebGLRenderer, type DataTexture, type ShaderMaterial, type WebGLRenderTarget } from 'three';
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js';
import { HOLE, MOST_EVENTS, addBody, clearWorld, cpuGravity, newWorld, positionsOut, removeBody, restore as restoreWorld, setBody, snapshot as snapshotWorld, takeEvents as takeWorldEvents, type Advanced, type BodyInit, type Gravity, type Limits, type Snapshot, type World } from './nbody';
import { pairsOrOctree } from './octree';

/** What the card path adds to the shared shape. */
export type CardGravity = Gravity & {
  /** Why it runs on the CPU ('' while on the card). */
  readonly reason: string;
  stats(): CardStats;
};

export type CardStats = { side: number; bodies: number; frames: number; steps: number; stalls: number; uploads: number };

export type CardOptions = {
  /** The card test; `probe` by default. False gives the CPU path. */
  probe?: () => boolean;
  /** Steps a frame at most (the card has no processor budget; this is its cap). Default: the world's `limits.most`. */
  most?: number;
  /** The hidden canvas to compute on (one of its own by default). */
  canvas?: OffscreenCanvas | HTMLCanvasElement;
};

/** True when this browser (or worker) can run the card path: WebGL2 with float colour buffers. */
export function probe(): boolean {
  try {
    const canvas = makeCanvas();
    if (!canvas) return false;
    const gl = canvas.getContext('webgl2') as WebGL2RenderingContext | null;
    if (!gl) return false;
    const ok = gl.getExtension('EXT_color_buffer_float') !== null;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

function makeCanvas(): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(1, 1);
  if (typeof document !== 'undefined') return document.createElement('canvas');
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// The passes

const HEAD = `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform int count;
uniform int side;
ivec2 at(int j) { return ivec2(j % side, j / side); }
`;

/** x += (v + a h/2) h: the drift, with the first half kick folded in (V is kicked by its own pass). */
const DRIFT = `${HEAD}
uniform sampler2D P; uniform sampler2D V; uniform sampler2D A; uniform float h;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 p = texelFetch(P, c, 0);
  vec4 a = texelFetch(A, c, 0);
  if (c.y * side + c.x >= count || a.w < 0.0) { gl_FragColor = p; return; }
  vec4 v = texelFetch(V, c, 0);
  gl_FragColor = vec4(p.xyz + (v.xyz + a.xyz * (0.5 * h)) * h, p.w);
}`;

/** v += a h/2. */
const KICK = `${HEAD}
uniform sampler2D V; uniform sampler2D A; uniform float h;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 v = texelFetch(V, c, 0);
  vec4 a = texelFetch(A, c, 0);
  if (c.y * side + c.x >= count || a.w < 0.0) { gl_FragColor = v; return; }
  gl_FragColor = vec4(v.xyz + a.xyz * (0.5 * h), v.w);
}`;

/** Every body's softened pull on this one (a merged-away body has negative mass and pulls nothing). */
const PULL = `${HEAD}
uniform sampler2D P; uniform sampler2D A; uniform float g; uniform float e2;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 old = texelFetch(A, c, 0);
  if (c.y * side + c.x >= count || old.w < 0.0) { gl_FragColor = old; return; }
  vec3 pi = texelFetch(P, c, 0).xyz;
  vec3 acc = vec3(0.0);
  for (int j = 0; j < count; j++) {
    vec4 pj = texelFetch(P, at(j), 0);
    vec3 d = pj.xyz - pi;
    float r2 = dot(d, d) + e2;
    float inv = inversesqrt(r2);
    acc += d * (max(pj.w, 0.0) * inv * inv * inv);
  }
  gl_FragColor = vec4(acc * g, old.w);
}`;

const REACH = `
uniform float hole; uniform float holeReach; uniform float reachMost;
bool isHole(float kind) { return abs(kind - hole) < 0.5; }
float reachOf(float r, float kind) { return isHole(kind) ? r * holeReach : r; }
`;

/** E = (eater's index or -1, how many lighter bodies touch this one). */
const EATER = `${HEAD}${REACH}
uniform sampler2D P; uniform sampler2D V; uniform sampler2D A;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  int i = c.y * side + c.x;
  vec4 pi = texelFetch(P, c, 0);
  vec4 ai = texelFetch(A, c, 0);
  if (i >= count || ai.w < 0.0 || pi.w <= 0.0) { gl_FragColor = vec4(-1.0, 0.0, 0.0, 0.0); return; }
  float ri = reachOf(texelFetch(V, c, 0).w, ai.w);
  float near = ri + reachMost;
  int best = -1;
  float bm = 0.0;
  float lighter = 0.0;
  for (int j = 0; j < count; j++) {
    if (j == i) continue;
    vec4 pj = texelFetch(P, at(j), 0);
    if (pj.w <= 0.0) continue;
    vec3 d = pj.xyz - pi.xyz;
    float d2 = dot(d, d);
    if (d2 >= near * near) continue;
    vec4 aj = texelFetch(A, at(j), 0);
    if (aj.w < 0.0) continue;
    float s = ri + reachOf(texelFetch(V, at(j), 0).w, aj.w);
    if (d2 >= s * s) continue;
    if (pj.w > pi.w || (pj.w == pi.w && j < i)) {
      if (best < 0 || pj.w > bm) { best = j; bm = pj.w; }
    } else {
      lighter += 1.0;
    }
  }
  gl_FragColor = vec4(float(best), lighter, 0.0, 0.0);
}`;

/**
 * The merge, written three times (OUT 0: P, 1: V, 2: A). A body eaten this step keeps its place and speed at the
 * moment it went, its mass negated (so it pulls and touches nothing) and DEAD in A.w for the readback.
 */
const MERGE = (out: 0 | 1 | 2): string => `${HEAD}${REACH}
#define OUT ${out}
uniform sampler2D P; uniform sampler2D V; uniform sampler2D A; uniform sampler2D E; uniform float g; uniform float e2;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  int i = c.y * side + c.x;
  vec4 p = texelFetch(P, c, 0);
  vec4 v = texelFetch(V, c, 0);
  vec4 a = texelFetch(A, c, 0);
  vec4 keep = OUT == 0 ? p : OUT == 1 ? v : a;
  if (i >= count || a.w < 0.0) { gl_FragColor = keep; return; }
  vec4 e = texelFetch(E, c, 0);
  int eat = int(e.x);
  if (eat >= 0) {
    if (texelFetch(E, at(eat), 0).x < 0.0) {
      if (OUT == 0) keep = vec4(p.xyz, -p.w);
      if (OUT == 2) keep = vec4(a.xyz, -1.0 - (float(eat) * 4.0 + a.w));
    }
    gl_FragColor = keep;
    return;
  }
  if (e.y < 0.5) { gl_FragColor = keep; return; }
  float m = p.w;
  vec3 mx = p.xyz * p.w;
  vec3 mv = v.xyz * p.w;
  float r3 = v.w * v.w * v.w;
  float rmost = v.w;
  float mmost = p.w;
  bool hol = isHole(a.w);
  int ate = 0;
  for (int j = 0; j < count; j++) {
    if (j == i || int(texelFetch(E, at(j), 0).x) != i) continue;
    vec4 pj = texelFetch(P, at(j), 0);
    vec4 vj = texelFetch(V, at(j), 0);
    float kj = texelFetch(A, at(j), 0).w;
    m += pj.w;
    mx += pj.xyz * pj.w;
    mv += vj.xyz * pj.w;
    r3 += vj.w * vj.w * vj.w;
    rmost = max(rmost, vj.w);
    mmost = max(mmost, pj.w);
    hol = hol || isHole(kj);
    ate += 1;
  }
  if (ate == 0) { gl_FragColor = keep; return; }
  vec3 x = mx / m;
#if OUT == 0
  gl_FragColor = vec4(x, m);
#elif OUT == 1
  gl_FragColor = vec4(mv / m, hol ? rmost * pow(m / max(1e-12, mmost), 1.0 / 3.0) : pow(r3, 1.0 / 3.0));
#else
  vec3 acc = vec3(0.0);
  for (int j = 0; j < count; j++) {
    if (j == i) continue;
    vec4 ej = texelFetch(E, at(j), 0);
    int ej0 = int(ej.x);
    if (ej0 >= 0 && texelFetch(E, at(ej0), 0).x < 0.0) continue;
    vec4 pj = texelFetch(P, at(j), 0);
    vec3 d = pj.xyz - x;
    float r2 = dot(d, d) + e2;
    float inv = inversesqrt(r2);
    acc += d * (max(pj.w, 0.0) * inv * inv * inv);
  }
  gl_FragColor = vec4(acc * g, hol ? hole : a.w);
#endif
}`;

// ---------------------------------------------------------------------------------------------------------------------
// The card path

type Pair = { rt: [WebGLRenderTarget, WebGLRenderTarget]; cur: 0 | 1; tex: DataTexture; data: Float32Array; read: Float32Array; pbo: WebGLBuffer };

type Kit = {
  side: number;
  gpu: GPUComputationRenderer;
  P: Pair;
  V: Pair;
  A: Pair;
  E: WebGLRenderTarget;
  drift: ShaderMaterial;
  kick: ShaderMaterial;
  pull: ShaderMaterial;
  eater: ShaderMaterial;
  merge: [ShaderMaterial, ShaderMaterial, ShaderMaterial];
};

const sideFor = (n: number): number => {
  let s = 4;
  while (s * s < n) s *= 2;
  return s;
};

/**
 * The card path over `world` (a new one by default), or the CPU path on the same world when the card can't run.
 * Call it on the thread that owns the drawing (the backdrop worker): the card's canvas is its own, hidden.
 */
export function gpuGravity(world: World = newWorld(), options: CardOptions = {}): CardGravity {
  const test = options.probe ?? probe;
  if (!test()) return onCpu(world, 'no WebGL2 with float colour buffers');
  let renderer: WebGLRenderer;
  let gl: WebGL2RenderingContext;
  let lost = false;
  let made: WebGLRenderer | null = null;
  try {
    const canvas = options.canvas ?? makeCanvas();
    if (!canvas) return onCpu(world, 'no canvas here');
    made = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    renderer = made;
    gl = renderer.getContext() as WebGL2RenderingContext;
    if (!renderer.extensions.has('EXT_color_buffer_float')) {
      renderer.dispose();
      return onCpu(world, 'no float colour buffers');
    }
    canvas.addEventListener('webglcontextlost', (event: Event) => {
      event.preventDefault();
      lost = true;
    });
  } catch (error) {
    try {
      made?.dispose();
    } catch {
      // Already broken: nothing more to free.
    }
    return onCpu(world, `the card would not start (${error instanceof Error ? error.message : String(error)})`);
  }

  let cpu: CardGravity | null = null;
  let kit: Kit | null = null;
  let count = 0;
  let dirty = true;
  let fence: WebGLSync | null = null;
  let inFlight = 0;
  // The clock as it was when the frame in flight began: put back if that frame is lost with the card.
  let readTime = 0;
  let readCarry = 0;
  const origin: [number, number, number] = [0, 0, 0];
  const stats: CardStats = { side: 0, bodies: 0, frames: 0, steps: 0, stalls: 0, uploads: 0 };

  const pair = (gpu: GPUComputationRenderer, side: number): Pair => {
    const tex = gpu.createTexture();
    const make = () => gpu.createRenderTarget(side, side, ClampToEdgeWrapping, ClampToEdgeWrapping, NearestFilter, NearestFilter);
    const pbo = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, side * side * 16, gl.STREAM_READ);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    return { rt: [make(), make()], cur: 0, tex, data: tex.image.data as Float32Array, read: new Float32Array(side * side * 4), pbo };
  };

  const freeKit = (k: Kit) => {
    for (const p of [k.P, k.V, k.A]) {
      p.rt[0].dispose();
      p.rt[1].dispose();
      p.tex.dispose();
      gl.deleteBuffer(p.pbo);
    }
    k.E.dispose();
    for (const m of [k.drift, k.kick, k.pull, k.eater, ...k.merge]) m.dispose();
    k.gpu.dispose();
  };

  const makeKit = (side: number): Kit => {
    const gpu = new GPUComputationRenderer(side, side, renderer);
    gpu.setDataType(FloatType);
    const shared = { count: { value: 0 }, side: { value: side } };
    const reach = { hole: { value: HOLE }, holeReach: { value: world.holeReach }, reachMost: { value: 0 } };
    const uni = (more: Record<string, { value: unknown }>) => ({ ...shared, ...more });
    const texs = () => ({ P: { value: null }, V: { value: null }, A: { value: null } });
    const forces = () => ({ g: { value: world.g }, e2: { value: world.soft * world.soft } });
    const k: Kit = {
      side,
      gpu,
      P: pair(gpu, side),
      V: pair(gpu, side),
      A: pair(gpu, side),
      E: gpu.createRenderTarget(side, side, ClampToEdgeWrapping, ClampToEdgeWrapping, NearestFilter, NearestFilter),
      drift: gpu.createShaderMaterial(DRIFT, uni({ ...texs(), h: { value: 0 } })),
      kick: gpu.createShaderMaterial(KICK, uni({ V: { value: null }, A: { value: null }, h: { value: 0 } })),
      pull: gpu.createShaderMaterial(PULL, uni({ P: { value: null }, A: { value: null }, ...forces() })),
      eater: gpu.createShaderMaterial(EATER, uni({ ...texs(), ...reach })),
      merge: [0, 1, 2].map((o) => gpu.createShaderMaterial(MERGE(o as 0 | 1 | 2), uni({ ...texs(), E: { value: null }, ...reach, ...forces() }))) as Kit['merge'],
    };
    stats.side = side;
    return k;
  };

  const cur = (p: Pair) => p.rt[p.cur];
  const next = (p: Pair) => p.rt[1 - p.cur];
  const swap = (p: Pair) => {
    p.cur = p.cur === 0 ? 1 : 0;
  };
  const set = (m: ShaderMaterial, values: Record<string, unknown>) => {
    for (const key in values) m.uniforms[key].value = values[key];
    m.uniforms.count.value = count;
  };

  /** Bodies' pull from P, into A (kinds kept). */
  const pullPass = (k: Kit) => {
    set(k.pull, { P: cur(k.P).texture, A: cur(k.A).texture, g: world.g, e2: world.soft * world.soft });
    k.gpu.doRenderTarget(k.pull, next(k.A));
    swap(k.A);
  };

  /** The CPU copy, as is, onto the card. */
  const upload = () => {
    const n = world.n;
    if (!kit || sideFor(n) > kit.side) {
      if (kit) freeKit(kit);
      kit = makeKit(sideFor(n));
    }
    const k = kit;
    let mass = 0;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < n; i += 1) {
      const m = Math.max(0, world.m[i]);
      mass += m;
      cx += world.x[i] * m;
      cy += world.y[i] * m;
      cz += world.z[i] * m;
    }
    origin[0] = mass > 0 ? cx / mass : 0;
    origin[1] = mass > 0 ? cy / mass : 0;
    origin[2] = mass > 0 ? cz / mass : 0;
    const P = k.P.data;
    const V = k.V.data;
    const A = k.A.data;
    P.fill(0);
    V.fill(0);
    A.fill(0);
    let reachMost = 0;
    for (let i = 0; i < n; i += 1) {
      const o = i * 4;
      P[o] = world.x[i] - origin[0];
      P[o + 1] = world.y[i] - origin[1];
      P[o + 2] = world.z[i] - origin[2];
      P[o + 3] = world.m[i];
      V[o] = world.vx[i];
      V[o + 1] = world.vy[i];
      V[o + 2] = world.vz[i];
      V[o + 3] = world.r[i];
      A[o + 3] = world.kind[i];
      reachMost = Math.max(reachMost, world.kind[i] === HOLE ? world.r[i] * world.holeReach : world.r[i]);
    }
    count = n;
    for (const p of [k.P, k.V, k.A]) {
      p.tex.needsUpdate = true;
      k.gpu.renderTexture(p.tex, cur(p));
    }
    // Twice the widest reach: a hole that grows by a merge inside this frame still finds what it touches.
    k.eater.uniforms.reachMost.value = reachMost * 2;
    for (const m of k.merge) m.uniforms.reachMost.value = reachMost * 2;
    pullPass(k);
    dirty = false;
    stats.uploads += 1;
  };

  /** One step of `h` on the card: the leapfrog, then the merges. */
  const step = (k: Kit, h: number) => {
    set(k.drift, { P: cur(k.P).texture, V: cur(k.V).texture, A: cur(k.A).texture, h });
    k.gpu.doRenderTarget(k.drift, next(k.P));
    set(k.kick, { V: cur(k.V).texture, A: cur(k.A).texture, h });
    k.gpu.doRenderTarget(k.kick, next(k.V));
    swap(k.P);
    swap(k.V);
    pullPass(k);
    set(k.kick, { V: cur(k.V).texture, A: cur(k.A).texture, h });
    k.gpu.doRenderTarget(k.kick, next(k.V));
    swap(k.V);
    if (world.merging) {
      set(k.eater, { P: cur(k.P).texture, V: cur(k.V).texture, A: cur(k.A).texture });
      k.gpu.doRenderTarget(k.eater, k.E);
      const outs = [k.P, k.V, k.A];
      for (let o = 0; o < 3; o += 1) {
        set(k.merge[o], { P: cur(k.P).texture, V: cur(k.V).texture, A: cur(k.A).texture, E: k.E.texture, g: world.g, e2: world.soft * world.soft });
        k.gpu.doRenderTarget(k.merge[o], next(outs[o]));
      }
      for (const p of outs) swap(p);
    }
  };

  /** Starts reading this frame's bodies back into pixel buffers (collected at the start of the next frame). */
  const startRead = (k: Kit) => {
    const rows = Math.max(1, Math.ceil(count / k.side));
    for (const p of [k.P, k.V, k.A]) {
      renderer.setRenderTarget(cur(p));
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, p.pbo);
      gl.readPixels(0, 0, k.side, rows, gl.RGBA, gl.FLOAT, 0);
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    renderer.setRenderTarget(null);
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    inFlight = count;
  };

  /** Collects the read in flight into the CPU copy (then it is exactly the card's state) and clears away merged bodies. */
  const finishRead = () => {
    const k = kit;
    if (!fence || !k) return;
    // A lost context answers nothing (its reads leave the old numbers in place), and its event comes later: ask it.
    if (gl.isContextLost()) return loseRead();
    if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) stats.stalls += 1;
    const floats = Math.max(1, Math.ceil(inFlight / k.side)) * k.side * 4;
    for (const p of [k.P, k.V, k.A]) {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, p.pbo);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, p.read, 0, floats);
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (gl.isContextLost()) return loseRead();
    gl.deleteSync(fence);
    fence = null;
    apply(k.P.read, k.V.read, k.A.read, inFlight);
  };

  const dropRead = () => {
    if (fence) gl.deleteSync(fence);
    fence = null;
  };

  /** The card is gone: the frame in flight is dropped and the clock put back to the last frame read back. */
  const loseRead = () => {
    lost = true;
    if (fence) {
      world.time = readTime;
      world.carry = readCarry;
    }
    fence = null;
  };

  const gone: number[] = [];
  const apply = (P: Float32Array, V: Float32Array, A: Float32Array, n: number) => {
    gone.length = 0;
    for (let i = 0; i < n; i += 1) {
      const o = i * 4;
      const dead = A[o + 3] < 0;
      if (dead) gone.push(i);
      world.x[i] = P[o] + origin[0];
      world.y[i] = P[o + 1] + origin[1];
      world.z[i] = P[o + 2] + origin[2];
      world.m[i] = dead ? -P[o + 3] : P[o + 3];
      world.vx[i] = V[o];
      world.vy[i] = V[o + 1];
      world.vz[i] = V[o + 2];
      world.r[i] = V[o + 3];
      world.ax[i] = A[o];
      world.ay[i] = A[o + 1];
      world.az[i] = A[o + 2];
      if (!dead) world.kind[i] = A[o + 3];
    }
    if (gone.length === 0) return;
    for (const i of gone) {
      const code = -1 - A[i * 4 + 3];
      const keep = Math.floor(code / 4 + 1e-6);
      const eatenKind = Math.round(code - keep * 4);
      if (world.events.length >= MOST_EVENTS) world.events.shift();
      world.events.push({
        id: world.id[keep],
        eaten: world.id[i],
        kind: world.kind[keep],
        eatenKind,
        eatenMass: world.m[i],
        eatenTag: world.tag[i],
        x: world.x[keep],
        y: world.y[keep],
        z: world.z[keep],
        vx: world.vx[keep],
        vy: world.vy[keep],
        vz: world.vz[keep],
        speed: Math.hypot(world.vx[i] - world.vx[keep], world.vy[i] - world.vy[keep], world.vz[i] - world.vz[keep]),
        time: world.time,
      });
    }
    for (let g = gone.length - 1; g >= 0; g -= 1) removeBody(world, world.id[gone[g]]);
    dirty = true;
  };

  /** The CPU copy made exact (the frame in flight collected): before any edit or snapshot. */
  const sync = () => {
    finishRead();
  };

  const fallBack = (): CardGravity => {
    if (!cpu) {
      loseRead();
      cpu = onCpu(world, 'the card was lost');
    }
    return cpu;
  };

  const advance = (frameSeconds: number, speed: number): Advanced => {
    if (!lost) finishRead();
    if (lost) return fallBack().advance(frameSeconds, speed);
    const limits: Limits = world.limits;
    const most = options.most ?? limits.most;
    const want = frameSeconds * speed;
    if (!(want > 0) || !(limits.h > 0)) return { substeps: 0, simulated: 0, speed: 0, capped: false };
    const total = world.carry + want;
    const asked = Math.floor(total / limits.h);
    const steps = Math.min(asked, most);
    const capped = asked > most;
    if (steps > 0 && world.n > 0) {
      if (dirty || !kit) upload();
      const k = kit as Kit;
      for (let s = 0; s < steps; s += 1) step(k, limits.h);
      readTime = world.time;
      readCarry = world.carry;
      startRead(k);
      stats.steps += steps;
    }
    world.time += steps * limits.h;
    stats.frames += 1;
    stats.bodies = world.n;
    if (capped) {
      world.carry = 0;
      const simulated = steps * limits.h;
      return { substeps: steps, simulated, speed: frameSeconds > 0 ? simulated / frameSeconds : 0, capped: true };
    }
    world.carry = Math.max(0, total - steps * limits.h);
    return { substeps: steps, simulated: want, speed, capped: false };
  };

  const edit = <T>(change: () => T): T => {
    if (lost) return change();
    sync();
    const out = change();
    dirty = true;
    return out;
  };

  return {
    get path() {
      return lost ? 'pairs' : 'card';
    },
    get reason() {
      return lost ? 'the card was lost' : '';
    },
    world,
    add: (b: BodyInit) => edit(() => addBody(world, b)),
    remove: (id: number) => edit(() => removeBody(world, id)),
    set: (id: number, b: Partial<BodyInit>) => edit(() => setBody(world, id, b)),
    advance,
    snapshot: (at?: number) => {
      if (!lost) sync();
      // Continue from exactly what the snapshot holds, so a restore replays this run bit for bit on the same card.
      dirty = true;
      return snapshotWorld(world, at);
    },
    restore: (s: Snapshot) => {
      if (!lost) dropRead();
      restoreWorld(world, s);
      dirty = true;
    },
    positions: (out: Float32Array, at?: readonly [number, number, number]) => positionsOut(world, out, at),
    takeEvents: () => takeWorldEvents(world),
    stats: () => ({ ...stats }),
    dispose: () => {
      if (!lost) {
        dropRead();
        if (kit) freeKit(kit);
      }
      fence = null;
      kit = null;
      // Let go of the context now, not at garbage collection; anything called later runs on the CPU over an empty world.
      renderer.forceContextLoss();
      renderer.dispose();
      lost = true;
      cpu?.dispose();
      clearWorld(world);
    },
  } as CardGravity;
}

/** The CPU path on `world` (all pairs, Barnes-Hut past 1,024 bodies), wearing the card path's shape. */
function onCpu(world: World, reason: string): CardGravity {
  world.forces = pairsOrOctree();
  world.accValid = false;
  const g = cpuGravity(world, 'pairs');
  return Object.assign(g, { reason, stats: (): CardStats => ({ side: 0, bodies: world.n, frames: 0, steps: 0, stalls: 0, uploads: 0 }) });
}
