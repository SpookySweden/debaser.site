// Prepends this stretch's line to the STARFIELD-2 hand-over (after its first "\n- ").
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
const s = fs.readFileSync(f, 'utf8');
const line = '2026-12-19 CYCLICAL: UV1a + def.ts LIVE (main d2cb2c7a, deploy-status LIVE 00:05Z). Gear-on six: crowd-hookup fixed (dots name their system, framed by inFrameOf; 76 claims, 43/43 plants), moon-weight and true-colour restated, dive pins fixed (e292c077, not pushed); dive bodyUnder sent to STARFIELD (its depth vs span). omega-rolls claim 3 and the dive film are NOT the gear: the film red is GL6b\'s spread (my ad58aedd; passes with SPREAD.on false): the meter now places by S.dotAt (777f840f) and sim.ts holdSpread stretches space about the aimed galaxy (testing). Rolls: seed 6 alone, frame 7217, still to probe.';
const at = s.indexOf('\n- ');
if (at < 0) throw new Error('no list');
fs.writeFileSync(f, `${s.slice(0, at)}\n- ${line}${s.slice(at)}`);
console.log('ok');
