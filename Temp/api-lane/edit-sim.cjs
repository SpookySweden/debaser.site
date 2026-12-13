const fs=require('fs');const f='app/lib/backdrops/cyclical/sim.ts';let s=fs.readFileSync(f,'utf8');const crlf=s.includes('\r\n');s=s.replace(/\r\n/g,'\n');
function rep(a,b){if(!s.includes(a))throw new Error('missing '+a.slice(0,50));s=s.replace(a,b);}
rep("import { DARK, drawEnding","import { AFTER, glowAt, SETTLE, waveRun, waveStrength } from './momentum';\nimport { DARK, drawEnding");
rep(`/** How bright the realm's pulse is at this real time, 0 (none, nearly always) to 1 (its middle). */`,
`/** Ms since the last realm pulse began (a pulse's slot holds all its carry-on: the next slot's pulse is 40 s or more away), or -1 before this slot's. */
function sincePulse(nowMs: number): number {
  const t = nowMs - CYCLE_EPOCH;
  const into = t - realmStart(Math.floor(t / REALM.slot));
  return into >= 0 && into < SETTLE ? into : -1;
}

/** The realm pulse with its carry-on (\`./momentum.ts\`): the ring's glow, 0 to 1: today's rise, then a slow cooling. */
export function realmGlow(nowMs: number): number {
  return glowAt(sincePulse(nowMs));
}

/** How bright the realm's pulse is at this real time, 0 (none, nearly always) to 1 (its middle). */`);
rep(`/** How much a pulse lightens the ring round a hole`,`/** The wave this frame (\`renderCyclical\` sets it, once, for every pane): how far it has run (0 to 1) and how strong it is (0: none). */
const wave = { run: 0, strength: 0 };

/** How much a pulse lightens the ring round a hole`);
rep("const pulse = env.still === true ? 0 : realmPulse(CYCLICAL_CLOCK.now());",
`const real = CYCLICAL_CLOCK.now();
  const pulse = env.still === true ? 0 : realmGlow(real);
  const since = env.still === true ? -1 : sincePulse(real);
  wave.run = waveRun(since);
  wave.strength = waveStrength(since);`);
rep("function drawHole(state: CyclicalState, pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lit: number, bright: number, floor: number): void {\n",
`function drawHole(state: CyclicalState, pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lit: number, bright: number, floor: number, rippling = false): void {
  if (rippling && wave.strength > 0) drawWave(pixels, w, h, cx, cy, r, bright, floor);
`);
rep("/**\n * A matter dot at the KNOT rung",`/**
 * The wave a realm pulse leaves round a hole: one thin dotted ring (the dither, like the glow) that runs out to \`AFTER.reach\` discs,
 * fast and then ever slower, thinning out as it goes (\`./momentum.ts\`). It lights only empty sky. Light only, no shape.
 */
function drawWave(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, bright: number, floor: number): void {
  const rr = r + r * AFTER.reach * wave.run;
  const lo = Math.max(0, rr - 1);
  const hi = rr + 1;
  const y0 = Math.max(0, Math.floor(cy - hi));
  const y1 = Math.min(h - 1, Math.ceil(cy + hi));
  const k = wave.strength * 0.5;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    const outer = hi * hi - dy * dy;
    if (outer <= 0) continue;
    const inner = lo * lo - dy * dy;
    const xo = Math.sqrt(outer);
    const xi = inner > 0 ? Math.sqrt(inner) : 0;
    // The ring's two arcs on this row: left of the middle and right of it.
    for (let side = 0; side < 2; side += 1) {
      const a = side === 0 ? cx - xo : cx + xi;
      const b = side === 0 ? cx - xi : cx + xo;
      const xa = Math.max(0, Math.floor(a));
      const xb = Math.min(w - 1, Math.ceil(b));
      for (let x = xa; x <= xb; x += 1) {
        if (pixels[y * w + x] !== 0) continue;
        const dx = x + 0.5 - cx;
        const edge = 1 - Math.abs(Math.sqrt(dx * dx + dy * dy) - rr);
        if (edge > 0 && edge * wave.strength > BAYER[((y & 3) << 2) + (x & 3)]) pixels[y * w + x] = mix(floor, bright, k * edge);
      }
    }
  }
}

/**
 * A matter dot at the KNOT rung`);
rep("drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor);\n    const look","drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor, rails.f < STILL_FROM);\n    const look");
rep("drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor);\n    }\n  }\n}","drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor, rails.f < STILL_FROM);\n    }\n  }\n}");
if(crlf)s=s.replace(/\n/g,'\r\n');fs.writeFileSync(f,s);
