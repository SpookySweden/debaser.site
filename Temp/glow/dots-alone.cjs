/* DOTS AND GLOW: what the parts cost by themselves (ms, the least and the middle of 400): the dots, the sowing, the disc. node Temp/glow/dots-alone.cjs [--window 384x216] [--glow 0.05] */
'use strict';
const { at } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, [w, h] = opt('window', '384x216').split('x').map(Number), glow = Number(opt('glow', 0.05));
const spent = {}, spy = (M, name) => { const was = M[name]; M[name] = (...a) => { const t = performance.now(), r = was(...a); (spent[name] ??= []).push(performance.now() - t); return r; }; };
const me = at(5979, 38, { w, h, up: 38, mist: { gas: 0.05, dust: 0.1, glow } }), D = me.L('starfieldplus/hearth-dots.ts'), H = me.L('starfieldplus/hearth.ts'), live = me.L('starfieldplus/hearth-live.ts');
for (const n of ['drawDots', 'sow', 'lightOf']) spy(D, n); for (const n of ['drawDisc', 'dress', 'heartTable']) spy(H, n);
const camera = { ...me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(me.g) };
for (let k = 0; k < 400; k += 1) { me.step(); me.draw(); }
for (let k = 0; k < 60; k += 1) { live.forgetHearth(); const px = new Uint32Array(w * h), it = live.hearthNow(me.g, me.g.portrait, camera, px, w, h, { wave: 1, palette: me.palette, still: true, ground: me.ground, age: 0.9, gas: 0.1, young: 0, mist: { gas: 0.05, dust: 0.1, glow } }); it.draw(); }
for (const [n, a] of Object.entries(spent)) { const s = [...a].sort((p, q) => p - q); console.log(`${n.padEnd(12)} ${s[0].toFixed(3)} / ${s[s.length >> 1].toFixed(3)}   (${s.length})`); }
