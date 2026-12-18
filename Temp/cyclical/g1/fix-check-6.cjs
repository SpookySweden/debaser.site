const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-hooks.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("  // 1c. On to the end of the road, then twenty frames with the turn kept.", "  const shownThen = galaxy.visit.shown;\n  const ofThen = galaxy.ruler.of;\n  // 1c. On to the end of the road, then twenty frames with the turn kept.");
rep("drift, shown: galaxy.visit.shown, of: galaxy.ruler.of, arrived,", "drift, shown: shownThen, of: ofThen, arrived,");
fs.writeFileSync(f, s);
console.log('ok');
