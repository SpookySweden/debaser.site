const fs = require('fs');
const nlOf = (s) => (s.includes('\r\n') ? '\r\n' : '\n');
let f = 'docs/STATE.md', s = fs.readFileSync(f, 'utf8'), nl = nlOf(s);
const a = "  claim, 534, holds), drive-cyclical (its = DIVES AGAIN step is red on main too).";
if (s.split(a).length !== 2) throw 'a';
s = s.replace(a, a + nl + "  V4a THE BRIEF ONES (CYCLICAL, 108fe96 live 2026-12-13, written and held, nothing seen yet): fated.ts deals PASS, CAUGHT" + nl +
  "  and SPIKE into slots of the list (SCALE-STRETCH section 22) behind BRIEF.on = false until V4b (PASS, CAUGHT: CYCLICAL) and" + nl +
  "  V4c (SPIKE: CROWD ONE) play them. Off, every list is main's old one to the bit. Check: check-omega-brief (16 claims, 10 plants).");
fs.writeFileSync(f, s);
f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
fs.writeFileSync(f, `STATE (2026-12-13 ~05:40Z, CYCLICAL): LIVE 108fe96 = V4a THE BRIEF ONES (fated.ts BRIEF off; pass/caught/spike, spikeLumps/spikeMoons; check-omega-brief 16 claims, 10 plants; PAIR_CLEAR 2.4 not the spec's 3.5: drawn worlds stand 2.4-5.5 sun radii out, so 3.5 left none). C8 part 1 live (STARFIELD 912b8fc7): scale-retained green. NEXT: GL1 WHERE YOU ARE (surroundings.ts) -> GL2 (count true meetings over 20 cycles first) -> GL6; V4b waits on V2 (light from two suns); T1 waits on G1.\n` + fs.readFileSync(f, 'utf8'));
console.log('ok');
