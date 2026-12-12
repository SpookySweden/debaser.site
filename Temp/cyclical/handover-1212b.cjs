const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
const s = fs.readFileSync(f, 'utf8').split('\n');
s[0] = 'STATE: working (2026-12-12 02:54Z): UNLIT GIANT aim fix LIVE 0f8fd17c (hover and roll share hoverDot; check-cyclical-aim-oval, plant caught; verify:clean ok, dive 470 held speed off; reds not mine: court timing, private-streams env, starfieldplus-grand DISC 526099/603817 on main, no cyclical import). INSIDE of an unlit galaxy: HOLD all options (coordinator): Luke\'s LUKE-COSMOLOGY.md (thinkers/OMEGA-STRUCTURE) says direct guided collapse, no star phase; thinker writes COSMOLOGY.md, coordinator sends its parts. NEXT: GRAND 4 (a) from Temp/cyclical/grand4a.patch (crowd-hookup 563 red to look at), then 60 Hz web (OK\'d, +0.26..0.99 ms), heart film into meter, GRAND 4 (c)(d)(e). Previous line below.';
fs.writeFileSync(f, s.join('\n'));
console.log('ok');
