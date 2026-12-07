// Push 3: OMEGA's readout readings are quiet (never drawn among the settings window's meters); `most` finite.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/cyclical/dive.ts');
const crlf = fs.readFileSync(file, 'utf8').includes('\r\n');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to) => {
  const parts = s.split(from);
  if (parts.length !== 2) throw new Error(`expected 1 of: ${from} (found ${parts.length - 1})`);
  s = parts.join(to);
};
swap("value: scaleOf(state), most: SCALES.length - 1 };", "value: scaleOf(state), most: SCALES.length - 1, quiet: true };");
swap("value: STAGES.indexOf(phase.place.stage), most: STAGES.length - 1 });", "value: STAGES.indexOf(phase.place.stage), most: STAGES.length - 1, quiet: true });");
swap("value: phase.place.age, most: 1 });", "value: phase.place.age, most: 1, quiet: true });");
swap("value: phase.place.years, most: Infinity });", "value: phase.place.years, most: Math.max(1, phase.place.years), quiet: true });");
swap("speed * GALAXY_DAY_S, most: Infinity });", "speed * GALAXY_DAY_S, most: 3 * GALAXY_DAY_S, quiet: true });");
swap("/** The `scale` reading (push 3)", "/** The `scale` reading (push 3; quiet: the readout's, not a meter of the window's)");
fs.writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('edit-3-2: ok');
