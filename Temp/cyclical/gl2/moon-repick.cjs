// CYCLICAL: check-cyclical-moon-weight watches GAL MIREN, since M3's sort (1c50b543) dealt QUO-55 a tight system (V1's tight cold
// suns have no moons, by design). Picked once, from the unplanted engine, frozen by name. Run once.
const fs = require('fs');
const f = 'Temp/check-cyclical-moon-weight.cjs';
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const swap = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`not once: ${a.slice(0, 80)}`);
  s = s.replace(a, b);
};
swap("// against its planet, not a crowded system's planets, so it keeps the system it was proved on, wherever a layout puts it.\n",
  "// against its planet, not a crowded system's planets, so it keeps the system it was proved on, wherever a layout puts it.\n" +
  "// 2026-12-18: GAL MIREN. GALAXY MEANING M3's sort (1c50b543, 12-13) re-orders the systems before V1's deal, which then dealt\n" +
  "// QUO-55 a tight cold system, and those have no moons by design (variety.ts). Of the 62 lone, untight systems from index 7\n" +
  "// with a planet of two or more moons, 3 held every claim here unplanted (GAL MIREN, ZE-70, LUX KORDRA); the rest lose a\n" +
  "// planet to a sister's strike or a moon to a passing planet before step 1,000, and 3 lose a moon to its sister moon (noted in\n" +
  "// the hand-over, not this check's claim). Picked once from the unplanted engine and frozen by name, so a plant cannot pass\n" +
  "// over systems until it finds one it does not touch. MOON_WEIGHT_SYSTEM names another, for a look only.\n");
swap("const WATCHED = process.env.MOON_WEIGHT_SYSTEM || 'QUO-55';", "const WATCHED = process.env.MOON_WEIGHT_SYSTEM || 'GAL MIREN';");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
