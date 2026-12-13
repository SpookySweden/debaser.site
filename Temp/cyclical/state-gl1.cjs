const fs = require('fs');
let f = 'docs/STATE.md', s = fs.readFileSync(f, 'utf8'); const nl = s.includes('\r\n') ? '\r\n' : '\n';
const a = "  V4c (SPIKE: CROWD ONE) play them. Off, every list is main's old one to the bit. Check: check-omega-brief (16 claims, 10 plants).";
if (s.split(a).length !== 2) throw 'a';
s = s.replace(a, "  V4c (SPIKE: CROWD ONE) play them. Off, every list is main's old one to the bit. Check: check-omega-brief (17 claims, 11 plants)." + nl +
  "  BRIEF is per kind since 88c1fb9 ({ pass, caught, spike }; one switched on never moves another's slots)." + nl +
  "  GL1 WHERE YOU ARE (CYCLICAL, 88c1fb9 live 2026-12-13): inside a galaxy the corner label says where it stands on the web" + nl +
  "  (`IN A KNOT OF 31 · NEAREST GALAXY 395 MILLION LY · PULLED HARD TOWARD A HOLE`; the hover too), read by patch from" + nl +
  "  surroundings.ts, the same at every DETAIL; voids crowd first and thin from about minute 33. Check: check-omega-where (28" + nl +
  "  claims, 5 plants). drive-cyclical dives by pressing = on (it passed or failed by the hour); its PULL-BACK step is red.");
fs.writeFileSync(f, s);
f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
fs.writeFileSync(f, `STATE (2026-12-13 ~10:17Z, CYCLICAL): LIVE 88c1fb9 = GL1 WHERE YOU ARE (837b339b) + BRIEF per kind + drive dive fix (8f4d7faf: = pressed on, no
  nudges; a subagent's diagnosis: the nudge changed the nearest dot and reset the zoom, 9 of 21 cycles dived). Strip: handovers/cyclical-gl1-strip.png.
  checks:changed 93/98: reds not mine (dive speed, private-streams, STARFIELD C8 part 2's unlit-gas/grand/structure heartgas WAITING_WIRING).
  NEXT (coordinator 12-13): drive PULL-BACK red ("- at the far end of the PULL-BACK climbs back out"); the fixed-pixel hover (pick a pixel
  from the frame's own dots; probeCyclical null when nothing under it; diag tools Temp/cyclical/diag/); then GL2 (count true meetings
  over 20 cycles first; GL2a widthAt); GL6 EXPANSION right after (Luke asked about it today). T1 waits on G1; V4b waits on V2.
` + fs.readFileSync(f, 'utf8'));
console.log('ok');
