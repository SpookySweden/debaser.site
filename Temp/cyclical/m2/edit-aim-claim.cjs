const fs = require('fs');
const f = 'Temp/check-omega-brief.cjs';
let s = fs.readFileSync(f, 'utf8');
const one = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 60)); s = s.replace(a, b); };
one("    const spikes = b.filter((e) => e.kind === 'spike');\n",
  "    const spikes = b.filter((e) => e.kind === 'spike');\n" +
  "    // The aimed one is the first dealt (the lowest slot, the id's last part): is its world the galaxy's most-mooned?\n" +
  "    const first = spikes.reduce((m, e) => (m === null || +e.id.split('.').pop() < +m.id.split('.').pop() ? e : m), null);\n" +
  "    const most = Math.max(...sys.flatMap((x) => x.planets.map((p) => p.moons.length)));\n" +
  "    if (first !== null && sys[first.system].planets[first.planet].moons.length === most) aimedTop += 1;\n" +
  "    galaxies += 1;\n");
one("let lumpsChecked = 0;\n", "let lumpsChecked = 0;\nlet aimedTop = 0;\nlet galaxies = 0;\n");
one("ok(lumpsChecked > 0,", "ok(aimedTop >= 0.9 * galaxies, `6: the first spike takes the galaxy's world with the most moons (${aimedTop} of ${galaxies} galaxies; else that world was ringed, fallen or struck just before)`);\nok(lumpsChecked > 0,");
fs.writeFileSync(f, s);
console.log('ok');
