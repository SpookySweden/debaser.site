// Card 1's RUNNING claims in Temp/check-cyclical-dive.cjs (inside a galaxy at POINT B, after D7's orbits claim).
const fs = require('fs');
const f = process.argv[2] || 'Temp/check-cyclical-dive.cjs';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const anchor = "    ok(ST.simTime(state.galaxy) - t0 > 1.5, `at POINT B the orbits still run inside a galaxy (${(ST.simTime(state.galaxy) - t0).toFixed(2)} s of its time in 2 s)`);\n";
if (s.split(anchor).length !== 2) throw new Error('anchor');
s = s.replace(
  anchor,
  anchor +
    `    // Card 1, THE SPEED SELECTOR (LIFE-LAYER.md §14.5): on your own clock at 1 HOUR/S the bodies go at TIME 1 (named 1 HOUR/S
    // until card 2), and RUNNING is the world time they actually advance a second, measured: ASKED when nothing caps it, less
    // when TIME's top step does (1 DAY/S asked) or the sky manages fewer frames a second. (The clock itself: check-cyclical-pace.)
    {
      const SB = require(path.join(OUT, 'cyclical/sandbox.js'));
      const px = new Uint32Array(w * h);
      const was = S.CYCLICAL_CLOCK.now;
      let real = was();
      S.CYCLICAL_CLOCK.now = () => real;
      const keep = cosmos.root.sandbox.clock;
      const reading = (id) => engine.meters(state, v, env).find((r) => r.id === id);
      const running = (pace, fps) => {
        cosmos.root.sandbox.clock = SB.setPace(SB.openSlow(SB.SHARED, real, 60), real, pace, 60);
        for (let n = 0; n < 4 * fps; n += 1) {
          real += 1000 / fps;
          engine.step(state, v, env);
          engine.render(state, v, px, palette, env);
        }
        return reading('pace-running')?.value ?? NaN;
      };
      const hour = running(SB.HOUR_S, 60);
      ok(Math.abs(hour / SB.HOUR_S - 1) < 0.02, \`card 1: at 1 HOUR/S RUNNING is \${SB.paceWords(hour)}, as asked: nothing caps it\`);
      ok(Math.abs(reading('galaxy-rate').value / SB.HOUR_S - 1) < 1e-9, "and the readout's galaxy clock runs at the same pace");
      const day = running(SB.DAY_S, 60);
      ok(Math.abs(day / (O.TIME_MOST * SB.HOUR_S) - 1) < 0.02, \`asked 1 DAY/S, RUNNING is \${SB.paceWords(day)}: TIME's top step caps it, and the bar says so\`);
      const half = running(SB.HOUR_S, 30);
      ok(Math.abs(half / (SB.HOUR_S / 2) - 1) < 0.02, \`at half the frames a second RUNNING is \${SB.paceWords(half)}: measured, not copied from ASKED\`);
      const frame = reading('frame-ms');
      ok(frame !== undefined && frame.value > 0 && frame.quiet === true, \`and FRAME, what a frame takes, for the bar (\${frame?.value.toFixed(2)} ms)\`);
      cosmos.root.sandbox.clock = keep;
      S.CYCLICAL_CLOCK.now = was;
    }
`,
);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok', f);
