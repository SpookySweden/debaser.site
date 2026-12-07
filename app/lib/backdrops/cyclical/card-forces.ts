/**
 * PORTABLE: CARDFORCES. CYCLICAL OMEGA's free-body pull on the graphics card, as a `Forces` hook for live-step.ts's
 * `forces` option (CYCLICAL scale, for push 6, SPEC-starfield-3.md).
 *
 * One call = ONE pass on a hidden WebGL2 canvas (an OffscreenCanvas, so it also runs in the backdrop worker): the bodies
 * go up as one float texture (x, y, z, mass, a texel each, less the centre of mass so float32 keeps its precision far
 * from the origin), every body sums the softened pull of every other as `allPairs` does (nbody.ts: the same softening,
 * the same G), and the accelerations are read back SYNCHRONOUSLY into the world's ax/ay/az in the same call (live-step
 * needs the pull the moment it asks; unlike gpu-gravity.ts there is no frame of lateness). A synchronous read waits for
 * the card, so on a small crowd the CPU is quicker: `least` (default 400) hands crowds under it to the CPU.
 *
 * Kinds are not sent: gravity does not depend on them (a hole's strength is already in `w.m`).
 *
 * FALLBACK to octree.ts's `pairsOrOctree()` (the numbers are exactly its own) when there is no WebGL2 or float colour
 * buffer, the card will not start, the context is lost (found at the start of a call, or by a read that comes back with
 * a lost context: that very call is then worked out on the CPU), or the call throws. `reason` says why; `path` is 'card'
 * or 'cpu'. `dispose` lets go of the context at once (browsers keep only about 16); calls after it run on the CPU.
 *
 * Accuracy: float32 on the card against float64 on the CPU, within about 1e-5 of the strongest pull on the body.
 */
import { FloatType, NearestFilter, ClampToEdgeWrapping, WebGLRenderer, type DataTexture, type ShaderMaterial, type WebGLRenderTarget } from 'three';
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js';
import { type Forces, type World } from './nbody';
import { pairsOrOctree } from './octree';
import { probe } from './gpu-gravity';

/** Measured on the gaming PC (RTX 3060, Chrome, Temp/cyclical/bench-scale.cjs): one card call is about 0.4 ms whatever the crowd, the CPU's pass is that long at about 350 bodies. */
export const MOST_CPU = 400;

export type CardForces = Forces & {
  readonly path: 'card' | 'cpu';
  /** Why it runs on the CPU ('' while on the card). */
  readonly reason: string;
  dispose(): void;
};

export type CardForcesOptions = {
  /** The card test; gpu-gravity.ts's `probe` by default. False gives the CPU path. */
  probe?: () => boolean;
  /** The hidden canvas to compute on (one of its own by default). */
  canvas?: OffscreenCanvas | HTMLCanvasElement;
  /** Crowds smaller than this go to the CPU (default 400: measured, the card's round trip costs more than the CPU's pass below about that). */
  least?: number;
  /** The CPU path to fall back to (`pairsOrOctree()` by default). */
  cpu?: Forces;
};

const HEAD = `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform int count;
uniform int side;
uniform sampler2D P;
uniform float g;
uniform float e2;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  int i = c.y * side + c.x;
  if (i >= count) { gl_FragColor = vec4(0.0); return; }
  vec3 pi = texelFetch(P, c, 0).xyz;
  vec3 acc = vec3(0.0);
  for (int j = 0; j < count; j++) {
    if (j == i) continue;
    vec4 pj = texelFetch(P, ivec2(j % side, j / side), 0);
    vec3 d = pj.xyz - pi;
    float r2 = dot(d, d) + e2;
    float inv = inversesqrt(r2);
    acc += d * (pj.w * inv * inv * inv);
  }
  gl_FragColor = vec4(acc * g, 0.0);
}`;

type Kit = { side: number; gpu: GPUComputationRenderer; tex: DataTexture; data: Float32Array; target: WebGLRenderTarget; material: ShaderMaterial; out: Float32Array };

const sideFor = (n: number): number => {
  let s = 8;
  while (s * s < n) s *= 2;
  return s;
};

function makeCanvas(): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(1, 1);
  if (typeof document !== 'undefined') return document.createElement('canvas');
  return null;
}

/** The pull of the free bodies on each other, on the card in one pass a call, or on the CPU when the card can't. */
export function cardForces(opts: CardForcesOptions = {}): CardForces {
  const cpu: Forces = opts.cpu ?? pairsOrOctree();
  const least = opts.least ?? MOST_CPU;
  let reason = '';
  let renderer: WebGLRenderer | null = null;
  let gl: WebGL2RenderingContext | null = null;
  let lost = false;
  let kit: Kit | null = null;

  const start = (): void => {
    if (!(opts.probe ?? probe)()) {
      reason = 'no WebGL2 with float colour buffers';
      return;
    }
    let made: WebGLRenderer | null = null;
    try {
      const canvas = opts.canvas ?? makeCanvas();
      if (!canvas) {
        reason = 'no canvas here';
        return;
      }
      made = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
      if (!made.extensions.has('EXT_color_buffer_float')) {
        made.dispose();
        reason = 'no float colour buffers';
        return;
      }
      gl = made.getContext() as WebGL2RenderingContext;
      canvas.addEventListener('webglcontextlost', (event: Event) => {
        event.preventDefault();
        lost = true;
      });
      renderer = made;
    } catch (error) {
      try {
        made?.dispose();
      } catch {
        // Already broken: nothing more to free.
      }
      renderer = null;
      gl = null;
      reason = `the card would not start (${error instanceof Error ? error.message : String(error)})`;
    }
  };
  start();

  const freeKit = (k: Kit): void => {
    k.target.dispose();
    k.tex.dispose();
    k.material.dispose();
    k.gpu.dispose();
  };

  const makeKit = (side: number): Kit => {
    const gpu = new GPUComputationRenderer(side, side, renderer as WebGLRenderer);
    gpu.setDataType(FloatType);
    const tex = gpu.createTexture();
    const target = gpu.createRenderTarget(side, side, ClampToEdgeWrapping, ClampToEdgeWrapping, NearestFilter, NearestFilter);
    const material = gpu.createShaderMaterial(HEAD, { count: { value: 0 }, side: { value: side }, P: { value: tex }, g: { value: 0 }, e2: { value: 0 } });
    return { side, gpu, tex, data: tex.image.data as Float32Array, target, material, out: new Float32Array(side * side * 4) };
  };

  /** Fails over to the CPU for good: a lost card does not come back. */
  const giveUp = (why: string): void => {
    reason = why;
    lost = true;
    if (kit) {
      try {
        freeKit(kit);
      } catch {
        // The context is gone: nothing to free.
      }
      kit = null;
    }
  };

  /** True when the card did this call's pull. */
  const onCard = (w: World): boolean => {
    const r = renderer as WebGLRenderer;
    const context = gl as WebGL2RenderingContext;
    if (context.isContextLost()) {
      giveUp('the card was lost');
      return false;
    }
    const n = w.n;
    const side = sideFor(n);
    if (!kit || side > kit.side) {
      if (kit) freeKit(kit);
      kit = makeKit(side);
    }
    const k = kit;
    // The origin: the centre of mass (float64 here), so float32 holds its precision wherever the bodies are.
    let mass = 0;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < n; i += 1) {
      const m = Math.max(0, w.m[i]);
      mass += m;
      cx += w.x[i] * m;
      cy += w.y[i] * m;
      cz += w.z[i] * m;
    }
    if (mass > 0) {
      cx /= mass;
      cy /= mass;
      cz /= mass;
    } else {
      cx = 0;
      cy = 0;
      cz = 0;
    }
    const data = k.data;
    for (let i = 0; i < n; i += 1) {
      const o = i * 4;
      data[o] = w.x[i] - cx;
      data[o + 1] = w.y[i] - cy;
      data[o + 2] = w.z[i] - cz;
      data[o + 3] = w.m[i];
    }
    k.tex.needsUpdate = true;
    const u = k.material.uniforms;
    u.count.value = n;
    u.g.value = w.g;
    u.e2.value = w.soft * w.soft;
    k.gpu.doRenderTarget(k.material, k.target);
    // Read it back now, whole rows, into a buffer kept between calls.
    const rows = Math.max(1, Math.ceil(n / k.side));
    r.setRenderTarget(k.target);
    context.readPixels(0, 0, k.side, rows, context.RGBA, context.FLOAT, k.out);
    r.setRenderTarget(null);
    if (context.isContextLost()) {
      giveUp('the card was lost');
      return false;
    }
    const out = k.out;
    for (let i = 0; i < n; i += 1) {
      const o = i * 4;
      w.ax[i] = out[o];
      w.ay[i] = out[o + 1];
      w.az[i] = out[o + 2];
    }
    return true;
  };

  const forces = ((w: World): void => {
    if (w.n === 0) return;
    if (renderer && !lost && w.n >= Math.max(least, 2)) {
      try {
        if (onCard(w)) return;
      } catch (error) {
        giveUp(`the card failed (${error instanceof Error ? error.message : String(error)})`);
      }
    }
    cpu(w);
  }) as CardForces;

  Object.defineProperties(forces, {
    path: { get: () => (renderer && !lost ? 'card' : 'cpu') },
    reason: { get: () => (renderer && !lost ? '' : reason || 'the card was lost') },
    dispose: {
      value: (): void => {
        if (kit) {
          try {
            freeKit(kit);
          } catch {
            // Gone already.
          }
          kit = null;
        }
        if (renderer) {
          // Let go of the context now, not at garbage collection.
          try {
            renderer.forceContextLoss();
            renderer.dispose();
          } catch {
            // Gone already.
          }
        }
        if (!lost) reason = 'disposed';
        lost = true;
      },
    },
  });
  return forces;
}
