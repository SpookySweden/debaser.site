/*
 * AUTO EVERYWHERE, the table: what each step takes and what it saves, at a place, 1920 x 1080.
 *   node Temp/AUTO-EVERYWHERE/table.cjs star|world|ground|galaxy|heart [rounds 7]
 * Steps in turns, round after round, so a machine that slows does it to all of them; the middle of each step's rounds (of each round its quicker quarter, which a busy machine blurs least), and of its difference
 * from step 0 in the same round. Then the same moment drawn at each step: how many cells are lit, how many differ from the step before, and
 * how many specks and small far galaxies are drawn. `NIGHT_SKY_TREE`: another tree (without AUTO's steps only step 0 means anything).
 */
const P = require('../NIGHT-SKY/pictures.cjs');
const [place, rounds = '7'] = process.argv.slice(2);
const { STEPS } = P.L.of('cyclical/auto-near.ts'); const N = P.L.of('starfieldplus/nightsky.ts');
const p = P.into(); const k = P.near(p.sky, 0.45);
({ star: () => P.stand(p, k, { zoom: 0.02 }), world: () => P.stand(p, k, { planet: P.worldOf(p.sky.systems[k]), radii: 6 }), ground: () => P.ground(p, k, 0.5), galaxy: () => { P.stand(p, k); p.sky.visit.zoom = p.sky.visit.shown = 30; }, heart: () => { p.act(P.L.of('cyclical/dive.ts').TO_HEART ?? 'to-heart'); if (!p.sky.visit?.heart) P.L.of('starfieldplus/sim.ts').goToHeart(p.sky, 0, p.gv()); p.skip(700); } })[place]();
const at = (v, share) => [...v].sort((a, b) => a - b)[Math.floor(v.length * share)]; const med = (v) => at(v, 0.5);
const PARTS = process.argv.includes('--parts');
const size = (cell) => { const w = Math.ceil(1920 / cell), h = Math.ceil(1080 / cell); if (p.env.w !== w) { Object.assign(p.env, { w, h }); p.px = new Uint32Array(w * h); } };
// `--parts`: what the steps are made of, one at a time.
const only = { field: 1, small: 1 }; { const field = N.drawField, small = N.drawSmall; N.drawField = (a, b, c, d, look) => field(a, b, c, d, PARTS ? { ...look, keep: only.field } : look); N.drawSmall = (a, b, c, d, look) => (only.small === 0 ? 0 : small(a, b, c, d, look)); }
const MADE = [['whole', 0, 1, 1], ['level 2 (gas in front)', 2, 1, 1], ['level 4 (and clouds coarser)', 4, 1, 1], ['specks half', 0, 0.5, 1], ['specks quarter', 0, 0.25, 1], ['far galaxies none', 0, 1, 0]];
const set = (n) => { if (!PARTS) return setStep(n); size(4); p.sky.gov.level = MADE[n][1]; p.sky.gov.night = 1; [only.field, only.small] = MADE[n].slice(2); };
const setStep = (n) => { size(n === STEPS.length - 1 ? 5 : 4); Object.assign(p.sky.gov, STEPS[n]); };
const run = (n, warm, count) => { const t = []; for (let f = 0; f < warm + count; f += 1) { set(n); const from = process.hrtime.bigint(); p.skip(1); p.draw(); if (f >= warm) t.push(Number(process.hrtime.bigint() - from) / 1e6); } return at(t, 0.25); };
run(0, 80, 1);
const by = (PARTS ? MADE : STEPS).map(() => []);
// (Each round begins at another step, so none is always the first.)
for (let r = 0; r < Number(rounds); r += 1) for (let n = 0; n < by.length; n += 1) { const s = (n + r) % by.length; by[s].push(run(s, 12, 24)); }
if (PARTS) { by.forEach((t, s) => console.log(`${place}, ${MADE[s][0]}: ${med(t).toFixed(2)} ms${s === 0 ? '' : `, saves ${med(t.map((q, r) => by[0][r] - q)).toFixed(2)}`}`)); process.exit(0); }
const drawn = { field: 0, small: 0 };
{ const field = N.drawField, small = N.drawSmall; N.drawField = (px, ...a) => { let was = 0; for (const c of px) if (c !== 0) was += 1; field(px, ...a); let now = 0; for (const c of px) if (c !== 0) now += 1; drawn.field = now - was; }; N.drawSmall = (...a) => (drawn.small = small(...a)); }
let before = null;
STEPS.forEach((_, s) => {
  set(s); if (p.sky.w !== p.env.w) p.skip(1); drawn.field = drawn.small = 0; p.draw(); // (No step of time between, but for the new grid's: one moment.)
  const px = p.px.slice(); const lit = px.reduce((n, c) => n + ((c & 0xffffff) !== 0 && c !== p.env.ground ? 1 : 0), 0);
  const other = before === null || before.length !== px.length ? null : px.reduce((n, c, i) => n + (c !== before[i] ? 1 : 0), 0); before = px;
  console.log(`${place} step ${s}: ${med(by[s]).toFixed(1)} ms${s === 0 ? '' : `, saves ${med(by[s].map((t, r) => by[0][r] - t)).toFixed(1)} of step 0`}; ${lit} cells lit of ${px.length}${other === null ? '' : `, ${other} not as the step before`}; specks ${drawn.field}, small far galaxies ${drawn.small}`);
});
