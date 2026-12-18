const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-fated.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep(`  'comet-always-projected': [LIVE_TS, "at: sky.geared?.() === true && !Number.isNaN(g.body.sx)", "at: false && !Number.isNaN(g.body.sx)"],
  'comet-always-drawn': [LIVE_TS, "at: sky.geared?.() === true && !Number.isNaN(g.body.sx)", "at: !Number.isNaN(g.body.sx)"],`,
`  'comet-always-projected': [LIVE_TS, "at: sky.geared?.() === true ? (", "at: false ? ("],
  'comet-always-drawn': [LIVE_TS, "at: sky.geared?.() === true ? (", "at: true ? ("],
  'comet-hidden-projected': [LIVE_TS, "(Number.isNaN(g.body.sx) ? null :", "(Number.isNaN(g.body.sx) ? seenOf(g.body, camera, w, h) :"],`);
fs.writeFileSync(f, s);
console.log('ok');
