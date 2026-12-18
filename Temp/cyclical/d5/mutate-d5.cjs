// D5's plants: each breaks one path of DETAIL's move back to AUTO, and the check named must go red. Sources restored after.
//   node Temp/cyclical/d5/mutate-d5.cjs [plant name]
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const STORE = 'app/lib/backdrops/store.ts';
const PLANTS = {
  'the default HIGH again (the def)': [['app/lib/backdrops/cyclical/def.ts', "  detail: 'auto',\n", "  detail: 'high',\n"], 'check-omega-looks.cjs,check-cyclical-sandbox.cjs'],
  'OMEGA on STARFIELDPLUS\'s stamp 2': [[STORE, '{ starfieldplus: 2, cyclical: 3 }', '{ starfieldplus: 2, cyclical: 2 }'], 'check-omega-looks.cjs'],
  'a copy of ONE LOOK\'s days read as before ONE LOOK': [[STORE, '  cyclical: { other: OMEGA_OLD_DEFAULTS, 2: OMEGA_ONE_LOOK_DEFAULTS },', '  cyclical: { other: OMEGA_OLD_DEFAULTS },'], 'check-omega-looks.cjs'],
  'a stamp-2 copy that moved nothing kept HIGH': [[STORE, '  const before = old !== undefined && def.knobs.some((knob) => knob.key in held);', "  const before = old !== undefined && (held._d === 2 || def.knobs.some((knob) => knob.key in held));"], 'check-omega-looks.cjs'],
  'a saved list of ONE LOOK\'s days read against today\'s base': [[STORE, 'held._sb === 2 ? (ONE_LOOK_SAVED_BASES[def.id] ?? SAVED_BASES[def.id])', 'held._sb === 99 ? (ONE_LOOK_SAVED_BASES[def.id] ?? SAVED_BASES[def.id])'], 'check-omega-looks.cjs'],
  'saved lists still written with stamp 2': [[STORE, 'const SAVED_BASE_STAMP = 3;', 'const SAVED_BASE_STAMP = 2;'], 'check-omega-looks.cjs'],
  'STARFIELDPLUS moved to stamp 3': [[STORE, '{ starfieldplus: 2, cyclical: 3 }', '{ starfieldplus: 3, cyclical: 3 }'], 'check-omega-looks.cjs'],
};
const only = process.argv[2];
let missed = 0;
for (const [name, [[rel, from, to], checks]] of Object.entries(PLANTS)) {
  if (only !== undefined && name !== only) continue;
  const file = path.join(ROOT, rel);
  const was = fs.readFileSync(file, 'utf8');
  const crlf = was.includes('\r\n');
  const s = was.replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error(`plant "${name}" does not fit`);
  const planted = s.replace(from, () => to);
  try {
    fs.writeFileSync(file, crlf ? planted.replace(/\n/g, '\r\n') : planted);
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'run-checks.cjs'), '--names', checks], { cwd: ROOT, encoding: 'utf8' });
    const out = (r.stdout || '') + (r.stderr || '');
    const red = /FAIL\s+check-/.test(out) || r.status !== 0;
    if (!red) missed += 1;
    console.log(`${red ? 'CAUGHT' : 'MISSED'}  ${name}${red ? ': ' + (out.match(/FAIL\s+\S+/g) ?? []).join(', ') : ''}`);
  } finally {
    fs.writeFileSync(file, was);
  }
}
console.log(missed === 0 ? 'every plant caught' : `${missed} MISSED`);
process.exit(missed === 0 ? 0 : 1);
