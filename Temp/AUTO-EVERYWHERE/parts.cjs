/*
 * AUTO EVERYWHERE, what each part of the sky costs: a frame with that part left out, in turns with the whole, at a place.
 *   node Temp/AUTO-EVERYWHERE/parts.cjs star|world|ground|air|system|galaxy     middle ms saved of 5 rounds of 25 frames
 */
const P = require('../NIGHT-SKY/pictures.cjs');
const place = process.argv[2] ?? 'star';
const S = P.L.of('starfieldplus/sim.ts');
const go = {
  galaxy: (p) => { P.stand(p, P.near(p.sky, 0.45)); p.sky.visit.zoom = p.sky.visit.shown = Math.min(S.zoomMost(p.sky, p.sky.visit, p.gv()), 1.25 ** 36); },
  system: (p) => P.stand(p, P.near(p.sky, 0.45), { zoom: 1 }), star: (p) => P.stand(p, P.near(p.sky, 0.45), { zoom: 0.004 }),
  world: (p) => { const k = P.near(p.sky, 0.45); P.stand(p, k, { planet: P.worldOf(p.sky.systems[k]), radii: 6 }); },
  ground: (p) => P.ground(p, P.near(p.sky, 0.45), 0.5), air: (p) => { const a = P.airy(p.sky); P.ground(p, a.k, 0, a.n); },
};
const m = (f) => P.L.of(`starfieldplus/${f}.ts`);
const N = m('nightsky'), B = m('body'), C = m('nebulae'), W = m('wisps'), BL = m('bloom'), K = m('skydial');
const none = () => 0;
const swap = (mod, name, to) => () => { const was = mod[name]; mod[name] = to(was); return () => { mod[name] = was; }; };
const both = (...all) => () => { const back = all.map((f) => f()); return () => back.forEach((f) => f()); };
const shed = (over) => swap(K, 'shedOf', (was) => (l) => ({ ...was(l), ...over }));
const PARTS = {
  'wisps none': shed({ wisps: 0 }), 'flow off': shed({ flow: false }), 'samples 2/3': shed({ samples: 2 / 3 }), 'samples 1/2': shed({ samples: 0.5 }), 'stars 0.7': shed({ starRank: 0.7 }),
  'field half': swap(N, 'drawField', (was) => (a, b, c, d, look) => was(a, b, c, d, { ...look, share: look.share / 2 })), 'field none': swap(N, 'drawField', () => none), 'small none': swap(N, 'drawSmall', () => none),
  'grains half': swap(B, 'drawBody', (was) => (a, b, c, d, e, o) => was(a, b, c, d, e, { ...o, count: o.count >> 1, stands: o.stands * 2 })), 'grains none': swap(B, 'drawBody', () => none),
  'clouds none': swap(C, 'drawClouds', () => none), 'bloom none': swap(BL, 'bloomDraw', () => none),
};
const p = P.into(); go[place](p);
const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
const frame = () => { const t = process.hrtime.bigint(); p.skip(1); p.draw(); return Number(process.hrtime.bigint() - t) / 1e6; };
const run = () => { for (let n = 0; n < 6; n += 1) frame(); const t = []; for (let n = 0; n < 25; n += 1) t.push(frame()); return med(t); };
for (let n = 0; n < 60; n += 1) frame();
const out = {}; const whole = [];
for (let r = 0; r < 5; r += 1) for (const [name, on] of Object.entries(PARTS)) { const a = run(); const off = on(); const b = run(); off(); whole.push(a); (out[name] ??= []).push(a - b); }
console.log(`${place}: whole ${med(whole).toFixed(1)} ms; saved: ${Object.entries(out).map(([k, v]) => `${k} ${med(v).toFixed(2)}`).join(', ')}`);
