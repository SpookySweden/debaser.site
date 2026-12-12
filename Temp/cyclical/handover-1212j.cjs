// Puts the 1212j STATE lines on top of the STARFIELD-2 hand-over (2026-12-12 ~22:50Z).
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
const line = [
  'STATE (2026-12-12 ~22:50Z, CYCLICAL): LIVE: CARD 1 speed selector 3dacbc0 (21:47Z; LIVE line sent; strip pictures I:\\DEBASER\\sessions\\handovers\\cyclical-card1-strip-pace.png and -x1k.png). LIVE: STARFIELD C8 asks 532a609 (unlit keeps own systems; keepHearts(galaxy, heart) scales the pull; sha sent to STARFIELD and coordinator). The three ONE LOOK reds were older-tree only (LANDER ab5379ad fixed them; coordinator: do not edit).',
  'DEEPFIELD hook-up HELD for coordinator-1211 word: SERVER bench (Temp/DEEPFIELD/bench.cjs via Temp/cyclical/deepfield-bench.sh) +0.51 ms at zoom 48, +1.47 at 24 vs the 0.2 limit; PC was off (gaming-pc.off, left alone). Patch committed at Temp/cyclical/deepfield-hookup-held.patch (sim.ts + check-structure WAITING_WIRING); on the word: git apply it, checks:changed, verify:clean, push, LIVE line to coordinator + LIVING SKY.',
  'QUEUE now (coordinator ~22:30Z): M2 ruler+words (plan Temp/cyclical/m2/plan.md) -> T1 MARK AND GO -> V4 (after THINK OMEGA design); G1 help STARFIELD. V1 THE DEAL moved to GRAND BODY; I answered its seam (via coordinator): one call after layoutGalaxy on lay.systems is fine; structure/layout/sorts are not mine; needs same order/x,y,z/count, seed-deterministic, HOME odd places untouched; asked coordinator who owns M3 sortSystems hook-up to share the LAYOUT_VERSION bump. Known reds now: crowd-hookup claim 1 (253 dots, red on main), scale-retained (T1 snap), dive frame-speed lines, grand, private-streams, drive-cyclical hover label null (red on main).',
].join('\n') + '\n';
fs.writeFileSync(f, line + fs.readFileSync(f, 'utf8'));
console.log('ok');
