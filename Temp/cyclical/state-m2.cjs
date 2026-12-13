const fs = require('fs');
const f = 'docs/STATE.md';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
const a = "  CYCLICAL's fix for HOME's dot (homeDotOf takes the dot one patch west of HOME, so HOME can be laid unlit and starless).";
if (s.split(a).length !== 2) throw 'a';
s = s.replace(a, "  CYCLICAL's fix for HOME's dot, now live (bbea1bd, 2026-12-13): homeDotOf takes the nearest dot in a HOME patch (at HIGH" + nl +
  "  the middle two columns tied and it went one patch west); check-cyclical-dive claims HOME at HIGH, MEDIUM and LOW." + nl +
  "  M2 THE RULER AND THE WORDS (CYCLICAL, bbea1bd live 2026-12-13, SCALE-STRETCH sections 8-9): at a sun the place line reads" + nl +
  "  NEAREST SUN n LY, then 3 SUNS WITHIN n LY where it is crowded or NOTHING WITHIN n LY where it is quiet (quiet.ts, the layout's" + nl +
  "  own lonely). A dotted ruler down the right edge, behind the windows: a tick per factor of ten from 120,000 LY to 300 M, the" + nl +
  "  six families on black tags, a marker at the view's width (in a system it reads in AU, so it steps down on arrival until G0)." + nl +
  "  OMEGA GRAND part 4 hooked up in the same push: LIVING SKY's far galaxies and companions behind the web (deepfield.ts)." + nl +
  "  Checks: check-cyclical-readout, check-cyclical-dive (red on main's own B1 RESET and V2 lines since V1 THE DEAL: every other" + nl +
  "  claim, 534, holds), drive-cyclical (its = DIVES AGAIN step is red on main too).");
fs.writeFileSync(f, s);
console.log('ok');
