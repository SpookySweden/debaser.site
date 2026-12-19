// Corrects 2026-12-19's hand-over line (exact-once): the dive film's cause was a guess (the spread's stretch); it is measured now.
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
const s = fs.readFileSync(f, 'utf8');
const a = "the film red is GL6b's spread (my ad58aedd; passes with SPREAD.on false): the meter now places by S.dotAt (777f840f) and sim.ts holdSpread stretches space about the aimed galaxy (testing).";
const b = "the film red starts at GL6b (my ad58aedd; passes with SPREAD.on false), but the CAUSE, measured by g1on/probe-drift.cjs, is the galaxy's OWN MOTION on its thread, older than GL6b, which draws it ~2.2x longer (a first fix, holdSpread, only undid the stretch: wrong, replaced). Now: the meter places by S.dotAt (777f840f); sim.ts followed/follow keeps the galaxy rolled on under a still pointer between rolls (option A, sent to coordinator-1218; B leave it, C slow the motion); check-cyclical-spread claim 12 + 4 plants. UNCOMMITTED, checks and plants queued (follow-checks.log, follow-plants.log). No push without the coordinator's OK.";
if (s.split(a).length !== 2) throw new Error('no fit');
fs.writeFileSync(f, s.replace(a, () => b));
console.log('ok');
