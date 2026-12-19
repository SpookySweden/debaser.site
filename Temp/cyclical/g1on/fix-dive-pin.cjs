// G1 gear-on red, check-cyclical-dive "STARFIELDPLUS's pinned DRIFT, dot for dot through OMEGA": the claim made wrong by the design.
// The two pins (DRIFT, RUSH) are STARFIELDPLUS's pictures from before the star gulf, taken from Temp/check-starfieldplus.cjs. The
// gulf's own law (starfieldplus/sim.ts drawStars): "Gear off: one camera, gearG 1, dot for dot." With the gear on every system is
// drawn STARS times as far apart, so the picture is meant to change. They are read with the gear off, which is what they pin;
// a change to the picture with the gear off still turns them red.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-dive.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  "  // Temp/check-starfieldplus.cjs: 'DRIFT is untouched, even at FLY-BYS 100' and OLD_RUSH[0] (FLY-BYS 0, the rush as before).\n",
  `  // Temp/check-starfieldplus.cjs: 'DRIFT is untouched, even at FLY-BYS 100' and OLD_RUSH[0] (FLY-BYS 0, the rush as before).
  // (G1, 2026-12-18: read with the star gulf off, which is what they pin. The gulf's law (starfieldplus/sim.ts drawStars): "Gear
  // off: one camera, gearG 1, dot for dot"; geared, each system is drawn STARS times as far apart, so the picture is meant to change.)
  const GEAR = require(path.join(OUT, 'starfieldplus/stretch.js'));
  const geared = GEAR.RATIOS.STARS !== 1;
  const gearOff = (draw) => {
    GEAR.gearStars(false);
    try {
      return draw();
    } finally {
      GEAR.gearStars(geared);
    }
  };
`,
);
rep(
  "  ok(stagesOff(() => print({ holes: 0, flybys: 100 }, 900)) === '6354b1c3fba9d89a',",
  "  ok(gearOff(() => stagesOff(() => print({ holes: 0, flybys: 100 }, 900))) === '6354b1c3fba9d89a',",
);
rep(
  "  ok(stagesOff(() => print({ mode: 'rush', flybys: 0 }, 1200)) === '0e22e9d141376621',",
  "  ok(gearOff(() => stagesOff(() => print({ mode: 'rush', flybys: 0 }, 1200))) === '0e22e9d141376621',",
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
