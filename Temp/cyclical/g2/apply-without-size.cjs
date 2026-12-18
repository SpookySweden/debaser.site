// G2 THE TRUE SUN (TRUE BODIES' lines, 2026-12-18, byte for byte as sent): while trueSun is on, OMEGA draws true size whatever SIZE
// says, so cyclical/def.ts does not offer the SIZE knob (a dead control). With RATIOS.SUN 1 (as shipped) the def is exactly today's.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'def.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep("import { STARFIELD_PLUS_DEF, withMix } from '../starfieldplus/def';\n", "import { STARFIELD_PLUS_DEF, withMix } from '../starfieldplus/def';\nimport { RATIOS } from '../starfieldplus/stretch';\n");
rep('export const CYCLICAL_DEF: BackdropDef = withGalaxy(OWN, withMix(STARFIELD_PLUS_DEF));', `// G2: while trueSun is on OMEGA draws true size whatever SIZE says, so the knob is not offered (a dead control); plain STARFIELDPLUS keeps it.
const withoutSize = (def: BackdropDef): BackdropDef => (RATIOS.SUN === 1 ? def : { ...def, knobs: def.knobs.filter((knob) => knob.key !== 'size') });
export const CYCLICAL_DEF: BackdropDef = withoutSize(withGalaxy(OWN, withMix(STARFIELD_PLUS_DEF)));`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
