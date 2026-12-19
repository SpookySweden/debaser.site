// docs/STATE.md: UV1a's line, from "BUILT, NOT WIRED" to wired (CYCLICAL's hook, 2e6e1945), and stamps.ts CYCLICAL's from now on.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'docs', 'STATE.md');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  "  UV1a GALAXIES IN THEIR OWN GRAINS, the stamp (GRAND ARMS-2, 2026-12-18; BUILT, NOT WIRED): `cyclical/stamps.ts` (pure; in check-structure's WAITING_WIRING until CYCLICAL hooks it into `shapeAt`'s cap in sim.ts).",
  "  UV1a GALAXIES IN THEIR OWN GRAINS, the stamp (GRAND ARMS-2 built it, CYCLICAL wired it, 2026-12-18, LIVE): zoomed into the web, the nearer galaxies are drawn in their own grains (a spiral's arms, an elliptical's swarm, a dwarf's faint cloud) in place of a plain oval. `cyclical/stamps.ts` is CYCLICAL's from now on (GRAND ARMS-2 archived); CYCLICAL's one change to it is additive: `stampAt(..., part = 1)` skips cells by a stable grain, byte for byte the same at 1. The hook (sim.ts `crowdDraw`): the halo, then the stamp, then the core; at most 64 stamped (`STAMP_LOOK`), the busiest first, and a galaxy stamped last frame stays stamped while it is inside the top 72, so none blinks on and off as you pan (29 changes over a 120-frame roll, none twice). Cost on the busiest knot, alone on the PC: +0.11 to +0.32 ms a frame (worst frame 3.83 ms median, 6.36 at the 95th, against Luke's 17). Check `Temp/check-cyclical-uv1a.cjs`, 23 claims, 17 plants (`Temp/cyclical/uv1a/mutate-uv1a.cjs`). Off check-structure's WAITING_WIRING.",
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
