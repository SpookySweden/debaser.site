const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-hooks.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("  const galaxy = state.galaxy;\n  step(10);\n  const k = K0;", "  const galaxy = state.galaxy;\n  // (A dive arrives following the middle: out in the drift is with no visit.)\n  ST.leaveVisit(galaxy);\n  step(10);\n  const k = K0;");
fs.writeFileSync(f, s);
console.log('ok');
