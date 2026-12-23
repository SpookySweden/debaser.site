// THE CLOUDS' SHADOWS, before and after: each view drawn with them and without, so what differs is shadow and nothing else.
//   there    of the ground by day, the share in a cloud's shadow, on land and on sea
//   changes  dragged slowly, of the shadow's cells the share that are in shadow in one picture and not in the next, though the same ground is under them
//   node Temp/terrain-readable/shadows.cjs
const { load, fly, BEFORE } = require('./lib.cjs');
const { keep, whereIn, far } = require('./flicker.cjs');
const OFF = { old: [['globe.ts', 'sTv[s] -= 1.4;', 'sTv[s] -= 0;']], now: [['read.ts', 'export const SHADOW = 0.36;', 'export const SHADOW = 0;']] };
const side = process.argv[2];
if (side === undefined) {
  const { spawnSync } = require('node:child_process');
  for (const s of ['old', 'now']) spawnSync(process.execPath, [__filename, s], { stdio: 'inherit' });
} else {
  const rev = side === 'old' ? BEFORE : undefined;
  const [A, B] = [load({ rev }), load({ rev, plants: OFF[side] })];
  for (const away of [2.2, 1.3, 1.1, 1.05, 1.035, 1.02, 1.01]) {
    const conf = { kind: 'temperate', nth: 0, path: 'drag', away, frames: 9, skip: 40, pace: 2 };
    const bare = [];
    fly(B, conf, (f) => bare.push(f.px.slice()));
    let was = null;
    let on = 0, land = 0, sea = 0, landIn = 0, seaIn = 0, moved = 0, held = 0;
    fly(A, conf, (f) => {
      const now = keep(f);
      const { at, biome } = { at: f.probe.PROBE_AT, biome: f.probe.sBiome };
      now.shadow = new Uint8Array(now.px.length);
      for (let i = 0; i < now.px.length; i += 1) if (far(now.px[i], bare[f.n][i]) >= 4) now.shadow[i] = 1;
      for (let i = 0; i < now.px.length; i += 1) {
        if (Number.isNaN(now.P[i * 3])) continue;
        const s = (((i / f.W) | 0) / at.SN | 0) * at.GW + ((i % f.W) / at.SN | 0);
        if (f.probe.sMu[s] < 0.1) continue;
        on += 1;
        if (biome[s] % A.T.BIOMES <= 2) { sea += 1; seaIn += now.shadow[i]; } else { land += 1; landIn += now.shadow[i]; }
        if (was === null) continue;
        const j = whereIn(was, now, i);
        if (j < 0 || (now.shadow[i] === 0 && was.shadow[j] === 0)) continue;
        held += 1;
        if (now.shadow[i] !== was.shadow[j]) moved += 1;
      }
      was = now;
    });
    console.log(side.padEnd(4), `${away}`.padEnd(6), `land in shadow ${(100 * landIn / Math.max(1, land)).toFixed(1)}%`.padEnd(24), `sea ${(100 * seaIn / Math.max(1, sea)).toFixed(1)}%`.padEnd(12), `changes a picture ${(100 * moved / Math.max(1, held)).toFixed(1)}% of the shadow`);
  }
}
