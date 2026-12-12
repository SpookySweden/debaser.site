// Brings the hand-over's STATE line and Next list up to 2026-12-12 (the unlit-giant fix, GRAND 4 (a) set aside, the 60 Hz cost).
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
let s = fs.readFileSync(f, 'utf8');
const lines = s.split('\n');
if (!lines[0].startsWith('STATE:')) throw new Error('no STATE line');
lines[0] = 'STATE: working (2026-12-12): UNLIT GIANT fix (coordinator-1211, Luke live) in the worktree, UNCOMMITTED: sim.ts aimOf takes the galaxy the hover names (new hoverDot; aim keeps its drawn offset), probeCyclical uses hoverDot; new Temp/check-cyclical-aim-oval.cjs (passes; fails with the old aim planted: Temp/cyclical/aim-oval-plant.cjs). checks:changed + dive-run (speed off) were running (logs Temp/cyclical/aim-changed.log, aim-dive.log). NEXT: if green, verify:clean, commit, push, deploy-status, read, LIVE line. Told the coordinator the cause, the inside today (dim blue swarm, 0 bright, no heart disc; Temp/cyclical/inside-*.png) and options a/b/c (pick b, first stars, 0 ms); do NOT build the inside until it asks Luke. GRAND 4 (a) SET ASIDE as Temp/cyclical/grand4a.patch (git apply it: ZOOM.most 160, SMUDGE.most 72, depth check pinned 160 + cap at 160, meter scenarios +6 rolls); its checks run: crowd-hookup red (an untouched visit 563 dots, wants 600-1300: look at it), dive court timing red (known). 60 Hz web cost measured and sent: +0.26..0.99 ms a frame (upper bound, Temp/cyclical/bench-web60.cjs); build it after (a). STARFIELD heart film committed (d38530b5); asked STARFIELD for a real heartAt export, fold the film into the meter after (a). Previous line below.';
s = lines.join('\n');
const a = '## Next\n';
if (s.split(a).length !== 2) throw new Error('no Next');
s = s.replace(a, () => `${a}1. (2026-12-12) Unlit giant fix: push and LIVE line. Then GRAND 4 (a) from Temp/cyclical/grand4a.patch (crowd-hookup 563 red to look at), then the 60 Hz web, then the heart film into the meter (STARFIELD's Temp/mk-heart-film.cjs; its JUMP 18 at the step-out's hand to the web is my pullOut), then GRAND 4 (c)(d)(e).\n`);
fs.writeFileSync(f, s);
console.log('ok');
