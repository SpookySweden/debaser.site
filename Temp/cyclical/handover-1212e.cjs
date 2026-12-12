// Puts the HALT STATE line on top of the STARFIELD-2 hand-over (Luke's halt, ~13:35Z 2026-12-12).
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
const line =
  "STATE: HALTED (2026-12-12 ~13:40Z, Luke via coordinator-1211: no heavy steps on PC or SERVER until RESUME). Branch claude/cyclical-omega at 51e167b2 = merge of origin/main af827957 (light void + grand-land-2) over 749d3e5d (the + key fix: dive check green 473 held, plant red 27 presses > 21; Temp/cyclical/eq-fix.log, eq-plant.log) over 469469b5 (60 Hz web). NOT PUSHED. The coordinator's push word is given for both pieces. Free prereview: 6 points, none holds (dot defined, focusDot, keyReach exported, O.WEB_EASE is dive.js's). checks:changed and verify:clean were STOPPED before they ran (queued behind TERRAIN). ON RESUME: npm run checks:changed (heavy-step), verify:clean -- HEAD (--worker-only), push origin HEAD:main (if refused: merge origin/main, verify:clean again), deploy-status, read, LIVE line to coordinator + one line for GRAND BODY (its drive: about 20 = presses with no ArrowLeft between). Also look at check-omega-rolls '1. how far in you are jumped on the web' (STARFIELD: red on main bde7c7e2, ESC at web zoom 23.3): see whether it is still red with the 60 Hz web; it may be mine.\n";
fs.writeFileSync(f, line + fs.readFileSync(f, 'utf8'));
console.log('ok');
