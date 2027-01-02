/* eslint-disable */
/**
 * ONE SHARED UNIVERSE (`app/lib/backdrops/shared-universe/`, `?shared=1`, off): what one drops, all see.
 *   keeper  SERVER's list: it stamps the moment itself, refuses what is no place in the web, twelve holes for all, three a person, one in five seconds; a hole is over after its three minutes of the universe's
 *   purse   one alone, always at work, can't hold the universe: an hour of it takes 70 minutes at most; two who take part together get further; who has left slows nothing
 *   two     two pages: one drops a hole, the other hears of it a moment later; then the same hole, at the same place, as big, to the last cell; one who comes a minute later too; both as slow, and nobody's universe ever went back
 *   hand    a press that became a drag sends nothing; a refused hole goes again; a clock of one's own sends nothing; the words say whose it is
 *   off     without the address a press is what it was, and nothing waits to be sent
 *   node Temp/check-omega-shared.cjs [--plants [name]] [--part two,off]
 */
'use strict';
const own = process.env.SHARED_PART; process.env.ONE_TIME_PART ??= 'shared';
const P1 = require('./check-omega-one-time.cjs'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), { spawn } = require('node:child_process');
const { clock, pass, differ } = P1, PARTS = ['keeper', 'purse', 'two', 'hand', 'off'], BUILT = path.join(__dirname, 'shared-out'), U = 'backdrops/shared-universe/';
const PLANTS = {
  'the page\'s own word for the moment': ['two', U + 'deeds.ts', '  SHARED.holes = news.holes;', '  SHARED.holes = news.holes.map((h) => ({ ...h, at: h.at + 40_000 }));'],
  'one alone may hold it for ever': ['purse', U + 'keeper.ts', 'PURSE = { most: 600,', 'PURSE = { most: 6000,'],
  'a thirteenth hole': ['keeper', U + 'keeper.ts', 'k.holes.length >= ROOM.all', 'false'],
  'a change told as it begins': ['two', U + 'keeper.ts', 'LEAD = 0.5;', 'LEAD = -1.5;'],
  'a place outside the web': ['keeper', U + 'keeper.ts', '!(hole.x >= 0 && hole.x < W)', 'false'],
  'a drag drops one too': ['hand', 'backdrops/cyclical/sim.ts', 'if (held === undefined) refused(SHARED.held);', ''],
  'the names written down': ['keeper', U + 'kept.ts', 'k.holes.map(({ id, at, x, y }) => ({ id, at, x, y }))', 'k.holes'],
  'sent without the address': ['off', 'backdrops/cyclical/sim.ts', 'if (SHARED.on && !root.sandbox.on && !root.sandbox.clock.own) {', 'if (!root.sandbox.on && !root.sandbox.clock.own) {'],
  'the others\' holes are mine': ['hand', 'backdrops/cyclical/sim.ts', 'poke.id === undefined || SHARED.mine.has(poke.id)', 'true'],
};
/** The sky's files, and the keeper's beside them. */
function build(out) { P1.build(out); for (const f of ['keeper', 'kept']) fs.writeFileSync(path.join(out, U + f + '.js'), ts.transpileModule(P1.text(U + f + '.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText); }
/** One reader's page with the address (or without). Each has files, and so a list, of its own. */
function page(dir, on = true) {
  const p = P1.open(dir, on), need = (f) => require(path.join(dir, 'backdrops', f)), [Q, C, K, D, O] = ['starfieldplus/shared-pace.js', 'cyclical/cycle.js', 'cyclical/sim.js', 'shared-universe/deeds.js', 'cyclical/one-hole-switch.js'].map(need);
  if (on) { Q.PACE.on = D.SHARED.on = true; Q.PACE.writes = false; }
  K.CYCLICAL_CLOCK.real = () => clock.real; K.CYCLICAL_CLOCK.now = () => C.universeMs(clock.real);
  return Object.assign(p, { Q, C, D, engine: p.O.omegaEngine, holes: O, drops: { ...p.knobs, pointer: 'hole' }, root: () => p.state.cosmos.root, since: () => (clock.real - C.CYCLE_EPOCH) / 1000 });
}
/** A press held for most of a second (past what is a click on a galaxy), and the hand let go again. `way`: how far it was dragged first. The `others` go on beside it. */
function press(p, x, y, way = 0, others = []) { const all = [p, ...others]; p.env.pointer = { x, y, down: true }; p.engine.press(p.state, x, y, p.drops, p.env, false); for (let n = 0; n < 50; n += 1) { clock.real += 1000 / 60; p.engine.step(p.state, p.drops, p.env); for (const q of others) q.step(); } p.made = p.root().pokes.some((q) => q.kind === 'hole'); for (let n = 1; n <= 20 && way > 0; n += 1) { p.env.pointer = { x: x + (way * n) / 20, y, down: true }; pass(all, 1 / 60); } p.env.pointer = { x: x + way, y, down: false }; pass(all, 1 / 60); p.env.pointer = null; pass(all, 1 / 60); }

/** Each page rolls dice of its own for what only twinkles; here they roll the same from now on, so that all else can be compared to the cell. */
const dice = (...pages) => { for (const p of pages) { let seed = 77; p.env.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); } };
/** A few seconds looked at by all alike: what fades in as it is drawn (a galaxy's gas) has come in for each. */
const drawn = (pages) => { for (let n = 0; n < 100; n += 1) { pass(pages, 1 / 30, 30); for (const p of pages) p.draw(); } };

function part(name, dir) {
  const words = [], ok = (good, said) => { assert.ok(good, said); words.push(`  ${name}: ${said}`); }, KE = require(path.join(dir, U + 'keeper.js')), D0 = require(path.join(dir, U + 'deeds.js')), EPOCH = require(path.join(dir, 'backdrops/cyclical/cycle.js')).CYCLE_EPOCH, Q0 = require(path.join(dir, 'backdrops/starfieldplus/shared-pace.js'));
  const id = (n) => `hole${String(n).padStart(8, '0')}`;
  if (name === 'keeper') {
    const k = KE.newKeeper('a'); let t = 2.3e6; const drop = (who, n, x = 0.4, y = 0.2) => KE.take(k, who, { hole: { id: id(n), x, y, at: 5 } }, t);
    ok(drop('ann', 1).ok && k.holes[0].at === EPOCH + t * 1000, 'a hole is taken, at the moment SERVER says');
    for (const [what, hole] of [['no number', { id: id(2), x: NaN, y: 0.1 }], ['outside', { id: id(2), x: 1.2, y: 0.1 }], ['below', { id: id(2), x: 0.2, y: 0.6 }], ['a name that is none', { id: 'x', x: 0.2, y: 0.2 }], ['the same again', { id: id(1), x: 0.2, y: 0.2 }]]) { t += 6; const said = KE.take(k, 'bob', { hole }, t); ok(!said.ok && said.why === 'bad', `refused: ${what}`); }
    ok(KE.take(k, 'bob', { work: 'god' }, t).why === 'bad', 'refused: work that is none');
    t = 2.4e6; const k2 = KE.newKeeper('b'), put = (who, n) => KE.take(k2, who, { hole: { id: id(n), x: 0.3, y: 0.3 } }, t); put('ann', 1); ok(put('ann', 2).why === 'soon', 'one in five seconds'); t += 5; put('ann', 2); t += 5; put('ann', 3); t += 5; const fourth = put('ann', 4); ok(fourth.why === 'yours' && fourth.wait > 60, `the fourth of one person waits ${fourth.wait} s`);
    for (let n = 5; n < 14; n += 1) put(`p${n}`, n); ok(k2.holes.length === 12 && put('zoe', 20).why === 'full', 'twelve for all, the thirteenth waits'); ok(JSON.stringify(KE.newsOf(k2, t, 3)).includes('ann') === false && JSON.stringify(KE.newsOf(k2, t, 3)).length < 4000, `what is told names nobody, and is ${JSON.stringify(KE.newsOf(k2, t, 3)).length} letters with twelve holes`);
    const KP = require(path.join(dir, U + 'kept.js')), text = KP.textOf(k2), again = KP.keeperFrom(text, 'z', t + 30); ok(!/ann|p5|who/.test(text) && JSON.stringify(KE.newsOf(again, t, 1).holes) === JSON.stringify(KE.newsOf(k2, t, 1).holes) && JSON.stringify(again.turns) === JSON.stringify(k2.turns), 'written down and read again after a restart: the same holes and the same pace, and nobody\'s name'); ok([null, '{', text.replace('"x":0.3', '"x":3'), text.replace('"rails":', '"rial":')].every((bad) => KP.keeperFrom(bad, 'z', t).holes.length === 0) && KP.keeperFrom(text, 'z', t + 9000).turns.length === 0, 'half a file, an odd one or an old one: an empty list');
    let over = 0; for (let s = 0; s < 900 && k2.holes.length > 0; s += 1) { t += 1; KE.tick(k2, t); over = s; } ok(k2.holes.length === 0 && over > 180 && over < 700, `all are over after ${over} s, and the universe runs quick again: ${k2.turns.at(-1).to}`); ok(D0.HOLE_LIVES * 1000 === require(path.join(dir, 'backdrops/cyclical/sim.js')).POKE.fade, 'as long as a hole of one\'s own lives');
  }
  if (name === 'purse') {
    const hours = (people) => { const k = KE.newKeeper('a'), from = 2.3e6; let worst = 0; const at = []; for (let s = 0; s < 4 * 3600; s += 1) { const t = from + s; if (s % 10 === 0) for (const who of people(s)) KE.take(k, who, { work: 'world' }, t); KE.tick(k, t); Q0.TURNS.list = k.turns; at.push(Q0.momentAt(t)); } for (let s = 0; s < at.length; s += 30) { let e = s; while (e < at.length && at[e] - at[s] < 3600) e += 15; if (e < at.length) worst = Math.max(worst, e - s); } return { worst: worst / 60, k }; };
    const one = hours(() => ['ann']); ok(one.worst > 64 && one.worst <= 70.1, `one alone, always there: an hour of the universe takes ${one.worst.toFixed(1)} minutes at most`); const six = hours((s) => [`p${Math.floor(s / 600) % 6}`]); ok(six.worst > 100, `six who take turns: ${six.worst.toFixed(0)} minutes`); const many = hours(() => Array.from({ length: 50 }, (_, n) => `p${n}`)); const deep = Math.max(...many.k.turns.map((l) => l.to)); ok(deep === Math.max(...one.k.turns.map((l) => l.to)) && deep < 1, `fifty at once bring it no deeper than one (${deep}), only for longer`);
    const k = KE.newKeeper('c'); let t = 2.3e6; KE.take(k, 'ann', { work: 'world' }, t); for (let s = 0; s < 20; s += 1) KE.tick(k, (t += 1)); ok(k.turns.length === 1 && k.turns[0].to > 0.9 && k.turns[0].at > 2.3e6, 'somebody on a world: one line, told before it begins'); KE.take(k, 'ann', { work: '' }, t); for (let s = 0; s < 70; s += 1) KE.tick(k, (t += 1)); ok(k.turns.at(-1).to === 0, 'gone: half a minute, and it gathers pace again');
  }
  const first = (at, on = true) => { clock.real = EPOCH + 24 * 3_600_000 + at * 1000; return page(dir, on); }, real = () => (clock.real - EPOCH) / 1000;
  const void_ = (p) => { for (const [x, y] of [[60, 40], [180, 100], [70, 100], [170, 36], [120, 20]]) if (p.engine.probe(p.state, x, y, p.drops, p.env) === null) return [x, y]; return [60, 40]; };
  if (name === 'two') for (const holes of [false, true]) {
    const a = first(1300), b = page(dir), k = KE.newKeeper('a'); a.holes.ONE_HOLE.on = b.holes.ONE_HOLE.on = holes; for (const p of [a, b]) p.D.hear(KE.newsOf(k, real(), 2)); pass([a, b], 5); const was = [a, b].map((p) => p.C.universeMs(clock.real)); let back = 0;
    const go = (pages, s) => { for (let n = 0; n < s * 30; n += 1) { const before = pages.map((p) => p.C.universeMs(clock.real)); pass(pages, 1 / 30, 30); pages.forEach((p, i) => { if (p.C.universeMs(clock.real) < before[i]) back += 1; }); } };
    const [x, y] = void_(a); const clean = b.draw(), apart0 = differ(a.draw(), clean); ok(apart0 === 0, `before anything is done the two are one: ${apart0} cells differ`); press(a, x, y, 0, [b]); dice(a, b); const out = a.D.takeOut(); ok(out !== null && out.holes.length === 1, `${holes ? 'new holes' : 'today\'s'}: a press in the void at ${x}, ${y} sends one hole`); ok(KE.take(k, 'ann', { hole: out.holes[0] }, real()).ok, 'SERVER takes it'); let heard = [0, 0];
    const tell = () => { for (const [i, p] of [a, b].entries()) { const list = p.Q.TURNS.list; p.D.hear(JSON.parse(JSON.stringify(KE.newsOf(k, real(), 2, heard[i])))); heard[i] = k.turns.at(-1)?.at ?? 0; } };
    a.D.hear(JSON.parse(JSON.stringify(KE.newsOf(k, real(), 2)))); heard[0] = k.turns.at(-1).at; go([a, b], 0.2); b.D.hear(JSON.parse(JSON.stringify(KE.newsOf(k, real(), 2)))); heard[1] = heard[0]; go([a, b], 3); const now = b.draw(); ok(differ(clean, now) > 10, `the other sees it: ${differ(clean, now)} cells are other than before`);
    for (let s = 0; s < 60; s += 1) { go([a, b], 1); if (KE.tick(k, real())) tell(); } const [pa, pb] = [a, b].map((p) => p.root().pokes.find((q) => q.kind === 'hole')); ok(pa.x === pb.x && pa.y === pb.y && pa.at === pb.at, 'the same place and the same moment, to the last digit'); drawn([a, b]); const [da, db] = [a.draw(), b.draw()], cells = differ(da, db), where = []; da.forEach((v, i) => { if (v !== db[i]) where.push([i % P1.W, Math.floor(i / P1.W)]); }); const span = (k) => `${Math.min(...where.map((w) => w[k]))} to ${Math.max(...where.map((w) => w[k]))}`; ok(cells === 0, `a minute on, ${cells} of ${P1.W * P1.H} cells differ${cells === 0 ? '' : ` (x ${span(0)}, y ${span(1)}; dropped at ${x}, ${y}; cameras ${JSON.stringify([a, b].map((p) => p.root().cam))}, heated ${[a, b].map((p) => p.root().heated)}, pokes ${[a, b].map((p) => p.root().pokes.length)})`}`); ok(a.Q.depthAt(real()) === b.Q.depthAt(real()) && a.C.universeMs(clock.real) === b.C.universeMs(clock.real) && a.C.universeMs(clock.real) - was[0] < 61_000, `both universes stand at the same moment (${((clock.real - a.C.universeMs(clock.real)) / 1000).toFixed(1)} s behind the real clock), and never went back (${back})`); ok(back === 0, 'never back');
    const c = page(dir); c.holes.ONE_HOLE.on = holes; c.D.hear(JSON.parse(JSON.stringify(KE.newsOf(k, real(), 3)))); pass([a, b, c], 1, 30); /* (A page opens as wide as the universe is at that moment: all three look at the whole of it now.) */ for (const p of [a, b, c]) p.act('wide'); pass([a, b, c], 6, 30); dice(a, b, c); drawn([a, b, c]); const late = differ(a.draw(), c.draw()); ok(late === 0, `one come a minute late: ${late} cells differ`);
    a.D.unheard(real()); pass([a], 25, 30); ok(a.Q.depthAt(real()) === 0, 'SERVER not heard any more: quick again by itself');
  }
  if (name === 'hand') {
    const a = first(1300); a.D.hear(KE.newsOf(KE.newKeeper('a'), real(), 1)); pass([a], 5); const [x, y] = void_(a); press(a, x, y, 40); ok(a.made && a.D.takeOut() === null && a.D.SHARED.waiting.length === 0 && a.root().pokes.every((p) => p.kind !== 'hole'), 'a press that became a drag drops nothing, here or there');
    pass([a], 2); press(a, x, y); const out = a.D.takeOut(); ok(out?.holes.length === 1, 'a press by itself does'); pass([a], 0.5); const spot = () => { const q = a.root().pokes.find((p) => p.kind === 'hole'); return q; }; ok(spot() !== undefined, 'and is seen here at once'); const said = () => { for (let dy = -6; dy <= 6; dy += 1) for (let dx = -6; dx <= 6; dx += 1) { const w = a.engine.probe(a.state, x + dx, y + dy, a.drops, a.env); if (typeof w === 'string' && w.startsWith('BLACK HOLE · ')) return w; } return null; }; ok(/YOURS/.test(said() ?? ''), `its words: ${said()}`);
    a.D.refused(out.holes[0].id); pass([a], 0.1); ok(spot() === undefined, 'refused, it is gone'); const k = KE.newKeeper('b'); KE.take(k, 'bob', { hole: { id: id(1), x: out.holes[0].x, y: out.holes[0].y } }, real()); a.D.hear(KE.newsOf(k, real(), 2)); pass([a], 1); ok(/ANOTHER HAND/.test(said() ?? ''), `somebody else's there: ${said()}`);
    a.root().sandbox = { ...a.root().sandbox, on: true, tool: 'hole' }; pass([a], 0.1); press(a, x, y + 8); ok(a.D.takeOut() === null, 'in SANDBOX nothing is sent');
  }
  if (name === 'off') { const a = first(1300, false); pass([a], 5); const [x, y] = void_(a); press(a, x, y); const q = a.root().pokes.find((p) => p.kind === 'hole'); ok(q !== undefined && Object.keys(q).join() === 'kind,x,y,at' && !a.D.SHARED.on, 'a press drops the hole it always did'); ok(a.D.takeOut() === null && a.D.SHARED.waiting.length === 0 && a.D.SHARED.seen === 0, 'and nothing waits to be sent'); ok(a.C.universeMs(clock.real) === clock.real, 'the universe goes by the real clock'); }
  return words;
}

const run = (name, dir) => new Promise((done) => { const c = spawn(process.execPath, [__filename], { env: { ...process.env, SHARED_PART: name, SHARED_DIR: dir } }); let out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (d) => (out += d)); c.on('close', (status) => done({ status, out })); });
const red = (out) => (out.match(/AssertionError[^\n]*/) ?? [out.slice(-1200)])[0].slice(0, 400);
async function main() {
  const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }; let bad = 0; build(BUILT);
  if (!process.argv.includes('--plants')) for (const got of await Promise.all(PARTS.filter((n) => arg('--part') === null || arg('--part').split(',').includes(n)).map(async (n) => ({ n, ...(await run(n, BUILT)) })))) { if (got.status !== 0) bad += 1; console.log(got.status === 0 ? got.out.trimEnd() : `RED ${got.n}: ${red(got.out)}`); }
  else for (const [name, [asked, file, from, to]] of Object.entries(PLANTS)) { if (arg('--plants') && !name.includes(arg('--plants'))) continue; const dir = `${BUILT}-plant`; fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(BUILT, dir, { recursive: true }); const src = P1.text(file).replace(/\r\n/g, '\n'), found = src.split(from).length === 2; fs.writeFileSync(path.join(dir, file.replace(/\.ts$/, '.js')), ts.transpileModule(src.replace(from, () => to), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText);
    const got = found ? await run(asked, dir) : { status: 0, out: 'its text is not in the code' }, caught = got.status !== 0 && /AssertionError/.test(got.out); if (!caught) bad += 1; console.log(`${caught ? 'caught' : 'MISSED'}: ${name}, by ${asked}: ${red(got.out)}`); fs.rmSync(dir, { recursive: true, force: true }); }
  fs.rmSync(BUILT, { recursive: true, force: true }); console.log(bad === 0 ? 'check-omega-shared: all held' : `check-omega-shared: ${bad} RED`); process.exit(bad === 0 ? 0 : 1);
}
if (own) console.log(part(own, process.env.SHARED_DIR).join('\n')); else void main();
