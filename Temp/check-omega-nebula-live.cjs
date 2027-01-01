/*
 * NEBULAE on the page (starfieldplus/nebula/live.ts, kept.ts, helper.ts): nothing waits, nothing jumps, it changes while you watch, everyone sees the same.
 *   node Temp/check-omega-nebula-live.cjs [--plant jump|wait|own|still|frame|stale|undimmed|twice|lost|holes|double|busy|blink|slows|darker|stuck|kept|behind|passed|gaps|dropped|edited|zips|again|wiped|blackout|stripes|silent|hand|impatient|halt|strip|comb|beside|veil|wax|coast|toosoon|tilted|boxes|builds|atonce]    each plant must turn it red
 * @serial (several claims read a clock: beside other checks on a shared machine it was red once, 24 Dec 2026, at half the speed; alone green 4 of 4)
 * The helper is the site's own (`makeHelper`), run here by hand: so many messages answered when this says so, on a clock of ours.
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { loader } = require('./SPLIT-OMEGA/same-sky.cjs');
let ROOT = path.join(__dirname, '..');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const LIVE = 'app/lib/backdrops/starfieldplus/nebula/live.ts';
const DARKER = '  const { ground, big } = how;\n  const scattered = how.scattered === true;\n  const page = ground & 0xffffff;';
const PLANTS = {
  zips: [LIVE, 'c.off = off / stood.size;', 'c.off = (off / stood.size) * (1 + 3 * (how.night ?? 0)); c.e.x *= 1 + 3 * (how.night ?? 0); c.e.y *= 1 + 3 * (how.night ?? 0); c.e.z *= 1 + 3 * (how.night ?? 0);'],
  jump: [LIVE, 'const SWAP = 0.85;', 'const SWAP = 0.0001;'],
  wait: [LIVE, '  const seen = views.filter((v) => v !== round && v.shown !== null', '  if (views.some((v) => v !== round && v.shown === null)) return false;\n  const seen = views.filter((v) => v !== round && v.shown !== null'],
  own: [LIVE, '(Math.floor(tick / ahead) + 1) * ahead;', 'tick + ahead * 1.07;'],
  still: [LIVE, 'if (want >= 1) newer(v, b);', 'pair.part = want;'],
  twice: [LIVE, 'const part = (end - least) / 256;', 'const part = 1;'],
  double: [LIVE, 'const inRound = seen.filter((v) => up > 0 && (has(roundNow, v) || has(roundWas, v)));', 'const inRound = seen.filter(() => false);'],
  blink: [LIVE, 'v.moved = v.of === v.shown.a ? Math.abs(out - v.out) / STALE : v.moved;', 'v.moved = Math.abs(out - v.out) / STALE;'],
  darker: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', DARKER, DARKER.replace('ground & 0xffffff', '0')],
  stuck: [LIVE, '(midway && !now.still && Math.abs(now.pace) > 0.02)', 'midway'],
  kept: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', '(resting ? 0 : makes.size)', 'makes.size'],
  beside: [LIVE, "const body = v !== round && near?.stood.making.kind === 'dark' ? passedBy(near) ** OWN * paleBy(near) ** strengthOf(lent) * outs * stays(blackThere(near)) : 1;", "const body = near?.stood.making.kind === 'dark' ? ((v === round ? 1 : passedBy(near)) * paleBy(near)) ** OWN * outs * blackThere(near) : 1;"],
  wax: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'export const BENDS = { aside: [0.26, 0.42], near: [1.25, 1.08], within: [0.35, 0.6] };', 'export const BENDS = { aside: [1e9, 2e9], near: [0, -1], within: [1e9, 2e9] };'],
  boxes: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'export const STEEP = { most: 0.5 };', 'export const STEEP = { most: 1e9 };'],
  builds: [LIVE, 'tiles.map((t) => new Piece(t))', 'tiles'],
  atonce: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'this.levels = near === t.near ? t.levels : undefined;', 'this.levels = undefined;'],
  tilted: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', ' && last.rx === c.rx && last.ry === c.ry && last.ux === c.ux && last.uy === c.uy && last.focal === c.focal', ''],
  coast: [LIVE, ': Math.min(v.took, COASTS);', ': Math.min(Math.max(v.took, all ? inside(nearestOf(v), fast) : 0), (0.8 * least) / Math.max(1e-6, fast));'],
  toosoon: [LIVE, 'const AT_HOME = 0.6;', 'const AT_HOME = 9;'],
  veil: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'if (most < LEAST) {', 'if (most * paled[at] < LEAST) {'],
  comb: [LIVE, 'c.off < ROUND ? (step', 'c.off < 1 ? (step'],
  stripes: [LIVE, 'const begun = held.row + 1 < held.turns;', 'const begun = false;'],
  silent: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', '    misses += 1;\n    level =', '    failed = true;\n    misses += 1;\n    level ='],
  hand: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', '      byHand = true;\n', '      failed = true;\n'],
  impatient: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', "if (said.type === 'busy') return;", "if (said.type === 'busy') return lost('busy');"],
  halt: ['app/lib/backdrops/starfieldplus/nebula/march.ts', 'folded ??= yield* foldsBySlices();', 'folded ??= foldsTable();'],
  strip: [LIVE, 'aside && right(v.ready[1 - n]) ? v.ready[1 - n] : null;', 'null;'],
  blackout: [LIVE, 'if (c === undefined || c.off >= 1.6 || holdsGoal(c)) return 1;', 'return 1;'],
  again: [LIVE, '&& asMade(c, shot) &&', '&& faces(c, shot) &&'],
  wiped: [LIVE, 'if (!kept && (how.now - v.seenAt > FORGET ||', 'if ((how.now - v.seenAt > FORGET ||'],
  behind: [LIVE, 'now.now - v.seenAt > FORGET ? 0 : 1', '1'],
  passed: [LIVE, 'const QUICKER = 4;', 'const QUICKER = 0;'],
  // (A hole in the first, rough picture of the sky round you: one tile of its every nine is bare.)
  gaps: [LIVE, '    shot.tiles = tiles.map((t) => new Piece(t));', '    shot.tiles = tiles.map((t, n) => new Piece(rough && round && n % 9 === 4 ? { ...t, under: new Int32Array(t.under.length), over: new Int32Array(t.over.length) } : t));'],
  dropped: [LIVE, '  if (!round.here && round.risen <= 0) forget(round);', '  if (round.members.length > 0 && round.members[0].off > 0.9) forget(round);'],
  edited: ['app/lib/backdrops/cyclical/nebula-hookup.ts', 'crowdAt(n, k) || (!gone(sky.sb, k)', 'crowdAt(n, k) || (how[k] !== 1'],
  slows: [LIVE, 'bands > 0 ? Array', 'false ? Array'],
  busy: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', 'hushed = msg.on;', ''],
  lost: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', 'if (looks.size + deals.size + (resting ? 0 : makes.size) === 0) end();\n    else rest();', 'end();'],
  holes: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'const keeps = 256 - (second >>> 24);', 'const keeps = veil === 0 ? 256 : 0;'],
  stale: [LIVE, 'return c === undefined ? 1 : Math.min(1, by(c.off) / by(shot.off));', 'return 1;'],
  undimmed: [LIVE, '  for (const d of held.dusty) {', '  for (const d of [] as Dusty[]) {'],
  frame: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'fly(c, ex, ey, ez, how.full === true);\n  const flat = tiles[0].plane === 0;', 'fly(c, c.x, c.y, c.z, how.full === true);\n  const flat = tiles[0].plane === 0;'],
};
if (plant !== null) {
  const [file, from, to] = PLANTS[plant];
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'nebula-live-plant-'));
  fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(copy, 'app', 'lib'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'Temp', 'NEBULAE', 'place.ts'), path.join(copy, 'Temp', 'NEBULAE', 'place.ts'));
  const s = fs.readFileSync(path.join(copy, file), 'utf8').replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error('the plant finds no place: ' + plant);
  fs.writeFileSync(path.join(copy, file), s.replace(from, () => to));
  ROOT = copy;
  process.on('exit', () => fs.rmSync(copy, { recursive: true, force: true }));
}
let bad = 0;
const ok = (good, said) => { if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${said}`); };
const [W, H] = [160, 90];
/** The clock the site's code reads: the loader's own, or while `at` is told (ms) that hour, going on as the real one does from when it was told. */
const real = performance, CLOCK = { at: null, told: 0, tell(ms) { CLOCK.at = ms; CLOCK.told = real.now(); } };
globalThis.__clockOfCheck = () => (CLOCK.at === null ? undefined : CLOCK.at + real.now() - CLOCK.told);
/** A page of its own: the site's code loaded afresh, its helper answering when `serve` is called. */
function page() {
  const L = loader(ROOT), Y = L.of('starfieldplus/nebula/live.ts'), HP = L.of('starfieldplus/nebula/helper.ts'), E = L.of('engine.ts'), LY = L.of('seeing/layers.ts');
  const p = { L, Y, HP, starts: 0, posted: 0, line: [], broken: false };
  p.worker = () => {
    p.starts += 1;
    const answers = [];
    const helper = HP.makeHelper((m) => answers.push(m), () => 0);
    const it = { onmessage: null, onerror: null, postMessage: (m) => { p.posted += 1; if (p.broken) throw new Error('gone'); p.line.push(() => { helper.take(structuredClone(m)); while (helper.more()) helper.goOn(); while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); }); }, terminate() { p.line = []; } };
    return it;
  };
  HP.nebulaThread.start = p.worker;
  p.serve = (n = Infinity) => { for (let k = 0; k < n && p.line.length > 0; k += 1) p.line.shift()(); };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(120 + ((n * 97) % 136), 60 + ((n * 57) % 196), 60 + ((n * 151) % 196))]));
  const eye = LY.eyeOf('natural', palette);
  p.now = 100;
  p.camera = { x: 0, y: 20, z: -260, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 88 };
  p.stood = [{ name: 'a', made: '8', making: { kind: 'birth', seed: 3, along: 0.5, long: 1.5, thick: 0.5, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }] }, x: 0, y: 0, z: 0, size: 150, ageAt: (f) => f, changes: true, on: [true] }];
  // (Its age is the universe's own hour here: a tick is a 512th of its life.)
  p.f = 0.4;
  p.sky = {};
  Y.standNebulae(p.sky, () => ({ f: p.f, clouds: p.stood }));
  p.how = { eye, inks: 'natural', ground: E.pixel(3, 7, 5), expose: 1, still: false };
  p.px = new Uint32Array(W * H);
  // (How much of the picture is another than a picture ago: a cell that goes over to another ink counts whole, from `WHOLE` of 765 up; one that is a little brighter or darker, by how much. Till 2026-12-23 any change at all
  // counted whole: right while a picture gave way cell by cell, each at once; now it does so in brightness, and every lit cell of the rows gone over changes by a hair. By this the same pictures come to a sixth of what they did, so the limits are a third to a fifth of what they were.)
  const WHOLE = 60, much = (a, b) => (a === b ? 0 : Math.min(1, (Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255))) / WHOLE));
  p.draw = (dt = 1 / 60) => { p.now += dt; const was = p.px; p.px = new Uint32Array(W * H); p.said = Y.drawNebulae(p.sky, p.px, W, H, p.camera, { ...p.how, now: p.now }); let n = 0; for (let k = 0; k < was.length; k += 1) n += much(was[k], p.px[k]); return n / (W * H); };
  /** Drawn, the helper answering, till nothing more is asked. */
  p.settle = () => { let most = 0; for (let k = 0; k < 900; k += 1) { most = Math.max(most, p.draw()); p.serve(); } return most; };
  p.lit = () => p.px.reduce((n, c) => n + Number(c !== 0), 0) / (W * H);
  return p;
}
{ const p = page(); p.Y.NEBULAE.on = false; p.draw(); ok(p.said === false && p.starts === 0 && p.lit() === 0, 'switched off: it draws nothing, starts no helper, and says so'); ok(/export const NEBULAE = \{ on: (true|false)( as boolean)? \};/.test(fs.readFileSync(path.join(ROOT, LIVE), 'utf8')), 'one switch'); }
const on = () => { const p = page(); p.Y.NEBULAE.on = true; return p; };
{ const p = on(); p.HP.nebulaThread.start = null; p.draw(); ok(p.said === false, 'no helper on this machine: it says so, and the old clouds are drawn'); }
/** The page for so many seconds, by a helper so many times slower than this machine (`slow`; 0: it takes what it is told and never says a word), from the hour `heals` on as quick as this one. */
function lived(p, seconds, { slow, heals = Infinity, each = () => {} }) {
  const before = p.HP.nebulaThread.start; let hand = null;
  p.HP.nebulaThread.start = () => {
    p.starts += 1;
    let free = p.now * 1000, begun = real.now(); const line = [], said = [], by = () => (p.now >= heals ? 1 : slow);
    const helper = p.HP.makeHelper((m) => (p.busy = (p.busy ?? 0) + Number(m.type === 'busy')) >= 0 && said.push({ m, at: free + (real.now() - begun) * by() }), () => free + (real.now() - begun) * by());
    const it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m) => line.push(structuredClone(m)), terminate() { if (hand === mine) hand = null; it.onmessage = null; } };
    // (It works in its own time: what it is told while it is at a piece it hears after that; what it says is heard when it has said it.)
    const mine = () => { const now = p.now * 1000; if (by() === 0) return; free = Math.max(free, now - 17); while (free < now && (line.length > 0 || helper.more())) { begun = real.now(); if (line.length > 0) helper.take(line.shift()); else helper.goOn(); free += (real.now() - begun) * by(); } while (said.length > 0 && said[0].at <= now) it.onmessage?.({ data: said.shift().m }); };
    hand = mine; return it;
  };
  const seen = { old: 0, first: null, most: 0, longest: 0 }, from = p.now;
  while (p.now - from < seconds) {
    CLOCK.tell((p.now + 1 / 60) * 1000); const t = real.now(), most = p.draw(); seen.longest = Math.max(seen.longest, real.now() - t); seen.most = Math.max(seen.most, most);
    if (p.said === false) seen.old += 1; if (seen.first === null && p.lit() > 0.02) seen.first = p.now - from;
    hand?.(); each(p);
  }
  CLOCK.at = null; p.HP.nebulaThread.start = before; return seen;
}
{ // A helper that is only slow is never taken for a dead one: ten times as slow, and thirty, your clouds come, and not one picture has the old ones (cycle 463 of SHIPPER's ride, 2026-12-24: the old ones for three minutes).
  // (`soon`: twice what it takes on a machine that has nothing else to do; this one may be at three other checks.)
  for (const [slow, soon] of [[10, 14], [30, 40]]) { const p = on(), s = lived(p, 90, { slow }); ok(s.old === 0 && s.first !== null && s.first < soon && p.starts === 1 && (slow < 30 || p.busy > 0), `a helper ${slow} times as slow as this machine: the cloud is there after ${s.first?.toFixed(1)} s (${soon} allowed), ${s.old} pictures of the old ones in a minute and a half, ${p.starts} helper started, ${p.busy} times it said it was at it still; asked for ${p.Y.NEBULAE_SEEN.less} of the dots by then`); }
}
{ // One that never says a word: asked again after a pause, and again, then the page's own hand, a slice of each picture; and once helpers are well again, one of them.
  const p = on(), whys = []; let last = ''; const s = lived(p, 330, { slow: 0, heals: p.now + 150, each: () => { const { why } = p.Y.NEBULAE_SEEN; if (why !== last) whys.push([p.now, (last = why)]); } });
  ok(s.old === 0 && s.first !== null && s.first < 120, `a helper that never says a word: ${s.old} pictures of the old clouds; the page's own is up after ${s.first?.toFixed(1)} s (120 allowed), by itself and small`);
  ok(/^a helper again/.test(last) && p.Y.NEBULAE_SEEN.less > 0.25 && p.starts >= 4, `once helpers are well again it is asked again: ${p.starts} started in all; ${whys.map(([at, why]) => `${(at - 100).toFixed(0)} s "${why}"`).join('; ')}`);
}
{ // How long a slice of the page's own hand is (it should end at 2 ms, and can only end where a piece of the work does): on a fresh page, with nothing made and nothing of the code made fast.
  // (Up to three times, and the best counts: what is slow of itself is slow every time, a pause of the machine is not. SHIPPER, 2026-12-24: alone on a machine it was red by one such pause.)
  const once = () => {
    const p = on(), K = p.L.of('starfieldplus/nebula/kept.ts'), t = []; let tiles = null;
    const mine = p.HP.makeHelper((m) => { if (m.type === 'seen') tiles = m.tiles; }, () => performance.now(), true);
    mine.take({ type: 'look', id: 1, parts: [{ block: { name: 'a', side: 32, making: p.stood[0].making }, age: 0.4, on: [true], x: 0, y: 0.13, z: -1.73, size: 1 }], frames: [K.outside(0, 0.13, -1.73, 45)], inks: { eye: p.how.eye, ground: p.how.ground, expose: 1 }, long: 1 });
    CLOCK.tell(1e6); while (mine.more()) { const a = real.now(); mine.goOn(2); t.push(real.now() - a); } CLOCK.at = null;
    const order = [...t].sort((a, b) => a - b), near = order[Math.floor(t.length * 0.95)] ?? 0, most = order.at(-1) ?? 0;
    return { good: tiles !== null && t.length > 20 && near < 4 && most < 12, said: `${t.length} slices, nineteen in twenty within ${near.toFixed(1)} ms, the longest ${most.toFixed(1)} (the ${t.indexOf(most) + 1}th)` };
  };
  const tries = [once()]; while (tries.length < 3 && !tries.at(-1).good) tries.push(once());
  ok(tries.at(-1).good, `the page's own hand, from nothing: a cloud made and looked at in slices (2 ms asked; nineteen in twenty within 4 and the longest 12 allowed, in one of three tries): ${tries.map((q) => q.said).join('; again: ')}`);
}
{ // One that cannot even be told anything: the page's own hand, the same.
  const p = on(); p.broken = true; const s = lived(p, 1, { slow: 1 }); ok(s.old === 0, 'a second with a quick helper: no old clouds');
  const q = on(); q.HP.nebulaThread.start = () => { q.starts += 1; throw new Error('gone'); }; const start = q.HP.nebulaThread.start; let [old, first] = [0, null]; const from = q.now;
  while (q.now - from < 40) { CLOCK.tell((q.now + 1 / 60) * 1000); q.HP.nebulaThread.start = start; q.draw(); if (q.said === false) old += 1; if (first === null && q.lit() > 0.02) first = q.now - from; }
  CLOCK.at = null; ok(old === 0 && first !== null && first < 30 && q.starts === 3, `a helper that cannot be started: ${q.starts} times tried, no old clouds, the page's own up after ${first?.toFixed(1)} s (30 allowed)`);
}
{ // Nothing waits.
  const p = on(); let still = true; for (let k = 0; k < 120; k += 1) { p.draw(); still &&= p.said === true && p.lit() === 0; }
  ok(still && p.posted > 0 && p.posted <= 3, `a helper that has not answered yet: the page goes on, and has asked ${p.posted} times, not every picture`);
  p.serve(1); const most = Math.max(...Array.from({ length: 120 }, () => p.draw())); ok(p.lit() > 0.1 && most < 0.02, `then it comes up: ${(p.lit() * 100).toFixed(0)}% of the cells, never more than ${(most * 100).toFixed(1)}% new in a picture`);
  const later = p.settle(); ok(later < 0.02, `and sharpens, never more than ${(later * 100).toFixed(1)}% in a picture`);
  // Against every cell looked at afresh, from the same place.
  const V = p.L.of('starfieldplus/nebula/volume.ts'), M = p.L.of('starfieldplus/nebula/makers.ts'), D = p.L.of('../../../Temp/NEBULAE/place.ts');
  const { stood: [s] } = p, v = V.finish(M.makeNebula({ ...s.making, side: 96 })); V.finish(V.lightVolume(v, p.f));
  const fresh = () => { const q = new Uint32Array(W * H); D.drawStanding(q, W, H, p.camera, [{ volume: v, x: 0, y: 0, z: 0, size: s.size, on: s.on }], p.how); return q; };
  /** How far apart two pictures are, by patches of five cells. */
  const apart = (a, b) => { let [sum, all] = [0, 0]; for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) { let [m, n] = [0, 0]; for (let j = 0; j < 5; j += 1) for (let i = 0; i < 5; i += 1) { m += a[(y + j) * W + x + i] & 255; n += b[(y + j) * W + x + i] & 255; } sum += Math.abs(m - n); all += Math.max(m, n); } return sum / all; };
  const same = apart(p.px, fresh()); ok(same < 0.12, `the kept picture against every cell looked at afresh: ${(same * 100).toFixed(1)}% apart`);
  p.camera = { ...p.camera, x: 14 }; p.draw(); const moved = apart(p.px, fresh()), out = apart(p.px, (() => { const q = p.camera; p.camera = { ...q, x: 0 }; const f = fresh(); p.camera = q; return f; })());
  ok(moved < 0.3 && moved < out, `a step aside, before a new one has come: ${(moved * 100).toFixed(1)}% from the truth there (unmoved it would be ${(out * 100).toFixed(1)}%)`);
  // (After a quick move the new one comes five times as fast, in a seventh of a second: an eighth of its cells a picture at the most.)
  const rest = p.draw(), swap = p.settle(); ok(rest < 0.05 && swap < 0.05 && apart(p.px, fresh()) < 0.12, `come to rest, its big dots are fine ones again (${(rest * 100).toFixed(1)}% of the cells, once), and no more than ${(swap * 100).toFixed(1)}% in a picture after`);
  const posted = p.posted; let rests = 0; for (let k = 0; k < 300; k += 1) { p.draw(); rests = Math.max(rests, p.Y.NEBULAE_SEEN.cells); }
  ok(p.posted === posted, 'standing still, nothing more is asked');
  // A longer step: now a new picture does come. (The first ten pictures are the big dots made fine again. The new one was seen from elsewhere: it has not moved on the screen. Taken for a move, every row was gone over
  // at once: a blink while each cell changed whole; since they change in brightness, four times the work of a picture at rest, just as it has two to draw. Till 2026-12-23 this was asked after the short step, where none comes.)
  const { looks } = p.Y.NEBULAE_SEEN; p.camera = { ...p.camera, x: 44 }; for (let k = 0; k < 10; k += 1) { p.draw(); p.serve(); }
  let [much_, laid] = [0, 0]; for (let k = 0; k < 600; k += 1) { much_ = Math.max(much_, p.draw()); laid = Math.max(laid, p.Y.NEBULAE_SEEN.cells); p.serve(); }
  const came = p.Y.NEBULAE_SEEN.looks - looks, off = apart(p.px, fresh());
  ok(came > 0 && much_ < 0.05 && off < 0.12, `a longer step: ${came} new pictures come, never more than ${(much_ * 100).toFixed(1)}% of the picture new at once, and then it is ${(off * 100).toFixed(1)}% from the truth there`);
  ok(laid < rests * 3, `and never more than ${(laid / rests).toFixed(1)} times the cells gone over that are at rest (3 allowed: two pictures, a quarter of the rows of each)`);
}
{ // It changes while you watch, as smoothly at any pace of pictures, and the same for everyone.
  const run = (fps, lag, seconds, goes = 0.3) => { const p = on(); p.settle(); const first = p.px; let most = 0; let waits = []; const steps = Math.round(seconds * fps); for (let k = 1; k <= steps; k += 1) { p.f = 0.4 + (goes * k) / steps; most = Math.max(most, p.draw(1 / fps)); if (p.line.length > 0 && waits.length === 0) waits = [k + lag * fps]; if (waits[0] <= k) { p.serve(1); waits = []; } } const share = most; p.f = 0.4 + goes; for (let k = 0; k < 400; k += 1) { p.draw(); p.serve(); } let n = 0; for (let k = 0; k < first.length; k += 1) n += Number(first[k] !== p.px[k]); return { p, most: share, changed: n / first.length }; };
  const a = run(60, 0.05, 20), b = run(25, 0.4, 20);
  ok(a.changed > 0.1 && a.most < 0.01, `a third of its life in 20 s: ${(a.changed * 100).toFixed(0)}% of the cells are others by the end, never more than ${(a.most * 100).toFixed(1)}% in a picture`);
  ok(b.most < 0.02, `on a machine with 25 pictures a second and a helper that takes 0.4 s: never more than ${(b.most * 100).toFixed(1)}%`);
  // (As fast as it goes at CYCLE 10; the slow one goes by twos: stopped at a tick they share, 216, and between two.)
  const apartAt = (tick) => { const [c, d] = [run(60, 0.05, 13, tick / 512 - 0.4), run(25, 0.4, 13, tick / 512 - 0.4)]; let n = 0; for (let k = 0; k < c.p.px.length; k += 1) n += Number(c.p.px[k] !== d.p.px[k]); return [n, c.changed]; };
  // (13% between two since NEBULA LOOK, 10 before: a cloud now covers more of the view, so more cells can be on their way from one tick to the next.)
  const [shared, between] = [apartAt(216), apartAt(214.5)];
  ok(shared[0] === 0 && shared[1] > 0.01 && between[0] < 0.13 * W * H, `at CYCLE 10's pace a quick machine and a slow one show the same picture: ${shared[0]} cells differ at a tick they share, ${((100 * between[0]) / (W * H)).toFixed(1)}% between two`);
}
{ // Motion off.
  const p = on(); p.how.still = true; p.settle(); let [n, frames] = [0, 0]; for (let k = 1; k <= 180; k += 1) { p.f = 0.4 + (k * 3) / 180 / p.Y.TICKS; if (p.draw() > 0) n += 1; frames += 1; p.serve(); } ok(n === 0, `motion off: three steps of its life go by and ${n} of ${frames} pictures differ from the last`);
  for (let k = 1; k <= 180; k += 1) { p.f = 0.4 + (3 + (k * 2) / 180) / p.Y.TICKS; n = Math.max(n, p.draw()); p.serve(); } ok(n > 0 && n < 0.05, 'and at the fourth the next takes its place, softly');
}
{ // A tab that slept an hour; a cloud that goes.
  const p = on(); p.settle(); const posted = p.posted; p.now += 3600; p.f = 0.8; const back = p.draw(); ok(p.posted - posted <= 2 && back < 0.03, `back after an hour asleep: ${p.posted - posted} asked, ${(back * 100).toFixed(1)}% changed in the first picture`);
  p.settle(); p.stood = []; let most = 0; for (let k = 0; k < 200; k += 1) most = Math.max(most, p.draw()); ok(p.lit() === 0 && most < 0.03, `a cloud that is gone goes softly: never more than ${(most * 100).toFixed(1)}% in a picture`); }
{ // From outside to within.
  const p = on(); p.settle(); let [most, least] = [0, 1]; for (let k = 0; k < 480; k += 1) { p.camera = { ...p.camera, z: -260 + k * 0.5 }; most = Math.max(most, p.draw()); least = Math.min(least, p.lit()); if (k % 6 === 0) p.serve(1); } p.settle(); ok(least > 0.1 && p.lit() > 0.3, `flown into in 8 s: there all the way (never under ${(least * 100).toFixed(0)}% of the cells)`); }
{ // Flown right into before the sky round you has come: the flat picture from outside lies behind you, and what is still left to it is bare; so that is soon over.
  // (Asked by patches of five cells, not by counting lit cells: the first picture is a rough one, and a fine one shows faint cells it has not. What it must have is the finished one's shape, with no hole.)
  const into = () => { const p = on(); p.camera = { ...p.camera, y: 0 }; p.settle(); p.camera = { ...p.camera, z: 40 }; for (let k = 0; k < 10; k += 1) p.draw(); return { p, bare: p.lit() }; };
  const patches = (px) => { const out = []; for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) { let n = 0; for (let j = 0; j < 5; j += 1) for (let i = 0; i < 5; i += 1) n += Number(px[(y + j) * W + x + i] !== 0); out.push(n / 25); } return out; };
  // The first picture alone: nothing more is answered once it begins to come.
  const one = into(); let [from, answers] = [-1, 0]; for (let k = 0; k < 200; k += 1) { one.p.draw(); if (from < 0 && one.p.lit() > one.bare + 0.02) from = k; if (from < 0 && k % 10 === 0) { one.p.serve(1); answers += 1; } }
  const first = patches(one.p.px), clear = first.filter((n) => n >= 0.3).length, two = into(); let to = -1;
  for (let k = 0; k < 200; k += 1) { two.p.draw(); if (k % 10 === 0 && answers > 0) { two.p.serve(1); answers -= 1; } const now = patches(two.p.px); if (to < 0 && first.every((n, at) => n < 0.3 || now[at] >= n * 0.6)) to = k; }
// (Asked of each patch with the eight round it: an edge may lie a little elsewhere in a rough picture, and a hole is bare all over.)
  one.p.settle(); const wide = W / 5, round = (of) => of.map((_, at) => { let [n, m] = [0, 0]; for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) { const [x, y] = [(at % wide) + p, Math.floor(at / wide) + q]; if (x >= 0 && x < wide && y >= 0 && y < H / 5) { n += of[y * wide + x]; m += 1; } } return n / m; }), done = round(patches(one.p.px)), rough = round(first), full = done.filter((n) => n >= 0.25).length, holes = done.filter((n, at) => n >= 0.25 && rough[at] < n * 0.3).length;
  ok(one.p.Y.NEBULAE_SEEN.within === 1 && one.bare < 0.5 * one.p.lit() && clear > 40 && from >= 0 && to >= from && to - from <= 24, `past the picture from outside, the first of the sky round you is all there ${to - from} pictures after it begins to come (${clear} patches of it)`);
  ok(full > 60 && holes === 0, `and it has the finished one's shape: ${holes} of the ${full} places that are lit when it is done are bare in it`);
}
{ // A flight out of a cloud and away, and one in, the helper slow: from one picture to the next its light changes no more than the camera's own move makes it, every line of sight worked out afresh at both places.
  const V = loader(ROOT), VO = V.of('starfieldplus/nebula/volume.ts'), MA = V.of('starfieldplus/nebula/makers.ts'), PL = V.of('../../../Temp/NEBULAE/place.ts');
  const excess = (z0, z1, to) => {
    const p = on(); p.how.to = to; p.camera = { ...p.camera, y: 6, z: z0 }; p.settle(); const { stood: [s] } = p, v = VO.finish(MA.makeNebula({ ...s.making, side: 56 })); VO.finish(VO.lightVolume(v, p.f));
    const patches = (px) => { const q = new Float32Array(20 * 11); for (let y = 0; y < 88; y += 1) for (let x = 0; x < W; x += 1) { const c = px[y * W + x]; q[(y >> 3) * 20 + (x >> 3)] += ((c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255)) / 64; } return q; }, far = (a, b) => a.reduce((sum, c, n) => sum + Math.abs(c - b[n]), 0) / a.length;
    let [kept, fresh, most, due, whole] = [null, null, 0, -1, 0];
    for (let k = 0; k <= 100; k += 1) {
      const t = Math.min(1, k / 80), e = t * t * (3 - 2 * t); p.camera = { ...p.camera, z: z0 + (z1 - z0) * e }; p.draw(); if (p.line.length > 0 && due < 0) due = k + 9; if (due === k) { p.serve(1); due = -1; }
      const q = new Uint32Array(W * H); PL.drawStanding(q, W, H, p.camera, [{ volume: v, x: 0, y: 0, z: 0, size: s.size, on: s.on }], p.how);
      const [a, b] = [patches(p.px), patches(q)]; whole = Math.max(whole, a.reduce((x, y) => x + y, 0) / a.length); if (kept !== null) { const more = far(a, kept) - far(b, fresh); most = Math.max(most, more); if (process.env.TRACE === '1') console.log(`TRACE ${z0} ${k} off ${(Math.hypot(6, p.camera.z) / 150).toFixed(2)}: ${more.toFixed(1)} of ${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(0)}, true ${(b.reduce((x, y) => x + y, 0) / b.length).toFixed(0)}, ${JSON.stringify(p.Y.NEBULAE_SEEN)}`); } [kept, fresh] = [a, b];
    }
    return most / whole;
  };
  const [out, into] = [excess(-40, -520), excess(-520, -40)]; ok(out < 0.065 && into < 0.065, `a flight out of a cloud and one into it: a picture changes by at the most ${(out * 100).toFixed(1)}% and ${(into * 100).toFixed(1)}% of the cloud's light more than the camera's own move makes it`);
  // (The page always says which star you go to, `draw-gas.ts`, and pictures are made ready along the line to it: the flight above is of a page that does not know.)
  const star = { x: 0, y: 6, z: -36 }, [from, toward] = [excess(-40, -520, star), excess(-520, -40, star)]; ok(from < 0.065 && toward < 0.065, `the same flights from and to a star the page has named: by at the most ${(from * 100).toFixed(1)}% and ${(toward * 100).toFixed(1)}%`);
}
{ // NIGHT (Luke, 2026-12-23: "they are really buggy and zip around as you zoom"): as you near a star no cloud moves and none shrinks: it is the same outline, only fainter.
  const p = on(); p.settle(); const sum = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), day = p.px, lightOf = (px) => px.reduce((n, c) => n + sum(c), 0); let [most, was] = [0, lightOf(day)];
  for (let k = 1; k <= 60; k += 1) { p.how.night = k / 60; p.draw(); const now = lightOf(p.px); most = Math.max(most, Math.abs(now - was) / lightOf(day)); was = now; } p.settle();
  let [other, all] = [0, 0]; for (let k = 0; k < day.length; k += 1) { const [a, b] = [day[k] !== 0, p.px[k] !== 0]; all += Number(a); other += Number(a !== b); }
  ok(all > 1000 && other < all * 0.01 && was < lightOf(day) * 0.75 && most < 0.03, `night comes at a star: the cloud keeps its place and its size (${other} of its ${all} cells come or go), and ${((100 * was) / lightOf(day)).toFixed(0)}% of its light, never more than ${(most * 100).toFixed(1)}% less in a picture`);
}
{ // Flown into faster than the helper can look: what was seen from outside dims as you come in, whole, before anything new has come. (To under 0.8 since NEBULA LOOK, 0.6 before: a cloud is hardly dimmer inside now.)
  const p = on(); p.camera = { ...p.camera, z: -400 }; p.settle(); const ground = p.how.ground & 255, lit = () => { let [n, sum] = [0, 0]; for (const c of p.px) if (c !== 0) { n += 1; sum += Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255); } return [n / p.px.length, sum / Math.max(1, n)]; };
  const [, before] = lit(); p.camera = { ...p.camera, z: -150 }; const looks = p.Y.NEBULAE_SEEN.looks; p.draw(); const [cells, after] = lit(); ok(p.Y.NEBULAE_SEEN.looks === looks && after < before * 0.8 && after > ground && cells > 0.5, `at its skin with only the picture from far off: ${((100 * after) / before).toFixed(0)}% as bright a cell as it was, and whole (${(100 * cells).toFixed(0)}% of the cells)`);
}
{ // The machine sleeps with a look out, and its timer wakes before the answer.
  const p = on(); let ran = null; const real = globalThis.setTimeout; globalThis.setTimeout = (f, ms) => { ran = f; return real(() => {}, 0); }; let got = 0;
  try { const h = p.HP.createHelper(p.worker, { now: () => 0 }); h.deal({ field: { kind: 'spiral', seed: 1, radius: 900, stage: 'young' }, suns: [], from: 0.2, to: 0.6, lives: [], seed: 1 }, () => { got += 1; }); ran(); p.serve(); } finally { globalThis.setTimeout = real; }
  ok(got === 1, `an answer still out when the helper would have been let go: ${got} of 1 came`);
}
{ // At rest at a star just outside a cloud, looking along its side, and then with your back to it: its two pictures for the way out are made once, and not over and over (a review found both, 2026-12-23).
  const asks = (turn) => { const p = on(); p.how.to = { x: 0, y: 0, z: -180 }; const [s, c] = [Math.sin(turn), Math.cos(turn)]; p.camera = { ...p.camera, x: 0, y: 0, z: -180, fx: s, fz: c, rx: c, rz: -s }; for (let k = 0; k < 1500; k += 1) { p.draw(1 / 20); p.serve(); } const { posted } = p; for (let k = 0; k < 600; k += 1) { p.draw(1 / 20); p.serve(); } return p.posted - posted; };
  const [side, back] = [asks(Math.PI / 2), asks(Math.PI)]; ok(side <= 2 && back <= 2, `half a minute more at rest beside a cloud: ${side} pictures asked looking along its side, ${back} with your back to it`);
}
{ // Come into a dark cloud: while its own picture gives way to the sky round you, a sun behind it is never dimmed twice.
  const p = on(); p.stood = p.stood.map((s) => ({ ...s, making: { ...s.making, kind: 'dark', lamps: [] }, on: [], changes: false })); p.camera = { ...p.camera, y: 0, z: -205 }; p.settle();
  const all = () => { let sum = 0; for (let y = 5; y < H; y += 6) for (let x = 5; x < W; x += 6) sum += p.Y.throughNebulae(p.sky, W, H, x + 0.5, y + 0.5, 900); return sum; };
  // (And after it about what its own picture alone leaves them from the same place: that picture stays ready beside the sky round you, and one that went on dimming would dim all through the change and after it alike.)
  p.camera = { ...p.camera, z: -190 }; p.draw(); const first = all(); let least = Infinity; for (let k = 0; k < 400; k += 1) { p.draw(); p.serve(); least = Math.min(least, all()); } const then = all(); ok(p.Y.NEBULAE_SEEN.within === 1 && least > then * 0.9 && then > first * 0.85, `as a cloud becomes the sky round you, the suns behind it keep at the least ${((100 * least) / then).toFixed(0)}% of what they have after, and after it ${((100 * then) / first).toFixed(0)}% of what its own picture alone left them there`);
}
{ // Come into a bright cloud from its skin: while one picture of it gives way to the other it is never brighter than before or after.
  const p = on(); p.camera = { ...p.camera, y: 0, z: -205 }; p.settle(); const light = () => p.px.reduce((n, c) => n + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), 0);
  const before = light(); p.camera = { ...p.camera, z: -190 }; let most = 0; for (let k = 0; k < 400; k += 1) { p.draw(); p.serve(); most = Math.max(most, light()); } const after = light(); ok(p.Y.NEBULAE_SEEN.within === 1 && most < Math.max(before, after) * 1.12, `as a cloud becomes the sky round you it is at the most ${((100 * most) / Math.max(before, after)).toFixed(0)}% as bright as before or after`);
}
{ // In it, a quick turn that slows: its big dots give way to fine ones, and no one picture is darker or brighter than those before and after it.
  // (Asked of a picture that is all dots of two tones, as they all were till NEBULA LOOK: of its clear steps hardly any light hangs on which rows are gone over.)
  const p = on(); Object.assign(p.L.of('starfieldplus/nebula/kept.ts').INK, { tones: 10, clear: 0 }); p.camera = { ...p.camera, x: 20, y: 0, z: -40 }; p.settle(); const light = () => p.px.reduce((n, c) => n + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), 0);
  const look = (yaw, pitch) => { const [s, c, u, d] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]; p.camera = { ...p.camera, fx: s * d, fy: u, fz: c * d, rx: c, ry: 0, rz: -s, ux: -s * u, uy: d, uz: -c * u }; };
  let [pitch, most, slowed, was, lights] = [0, 0, 0, 0, [light(), light()]];
  for (let k = 0; k < 480; k += 1) { const by = 2.4 * Math.cos(k / 14); slowed += Number(was > 1.4 && Math.abs(by) <= 1.4); was = Math.abs(by); pitch += by / p.camera.focal; look(0.4, pitch); p.draw(); if (k % 9 === 0) p.serve(1); lights = [...lights.slice(-2), light()]; if (k > 1) most = Math.max(most, Math.abs(lights[1] - (lights[0] + lights[2]) / 2) / lights[1]); }
  ok(p.Y.NEBULAE_SEEN.within === 1 && slowed >= 10 && most < 0.015, `inside, a quick turn slows ${slowed} times: no picture is out by more than ${(most * 100).toFixed(1)}% of its light from the two beside it`);
}
{ // The making rests while it is told to, and goes on after.
  const p = on(), said = [], h = p.HP.makeHelper((m) => said.push(m.type), () => 0); h.take({ type: 'make', id: 1, block: { name: 'q', side: 16, making: p.stood[0].making } }); h.take({ type: 'hush', on: true }); const idle = !h.more(); for (let k = 0; k < 50; k += 1) h.goOn(); const none = said.length; h.take({ type: 'hush', on: false }); for (let k = 0; k < 400 && h.more(); k += 1) h.goOn();
  ok(idle && none === 0 && said.join() === 'made', `told to rest, the helper makes nothing (${none} made), and then goes on (${said.join()})`);
}
{ // Turning at a pace just between two of the paces its rows are gone over at, quicker and slower by turns: every row is still gone over (every sixth was not, and stood there as level stripes: SHIPPER, 2026-12-24).
  const p = on(); p.camera = { ...p.camera, y: 0 }; p.settle(); let turn = 0; const face = () => { const [s, c] = [Math.sin(turn), Math.cos(turn)]; p.camera = { ...p.camera, fx: s, fz: c, rx: c, rz: -s }; };
  for (let k = 0; k < 90; k += 1) { turn += (k % 2 === 0 ? 0.42 : 0.56) / p.camera.focal; face(); p.draw(); }
  const seen = p.px; p.draw(0.2); const whole = p.px, rows = []; let [worst, lit] = [0, 0];
  for (let y = 0; y < H; y += 1) { let [apart, all] = [0, 0]; for (let x = 0; x < W; x += 1) { const [a, b] = [seen[y * W + x], whole[y * W + x]]; if (a === 0 && b === 0) continue; all += 1; apart += Number((a === 0) !== (b === 0)); } rows.push(all > 8 ? apart / all : -1); if (all > 8) { lit += 1; worst = Math.max(worst, apart / all); } }
  // (A row left behind is one that is out of step with those beside it. Loose dots at a frayed edge come and go in every row alike as it turns: by how much a row was apart by itself, 35 allowed, those were counted too, and since the clouds' edges are veils, 2026-12-24, that came to 47.)
  let lone = 0; for (let y = 2; y < rows.length - 2; y += 1) { const beside = [rows[y - 2], rows[y - 1], rows[y + 1], rows[y + 2]].filter((q) => q >= 0); if (rows[y] >= 0 && beside.length === 4) lone = Math.max(lone, rows[y] - [...beside].sort((a, b) => a - b)[2]); }
  ok(lit > 30 && lone < 0.25, `turning between two paces for a second and a half, no row is left behind: of ${lit} rows none is more than ${(lone * 100).toFixed(0)}% of its cells out of step with those beside it (25 allowed; the worst by itself ${(worst * 100).toFixed(0)}%)`);
}
{ // Between a dark cloud and a bright one, in both: the bright one is as bright a step nearer to the dark as a step nearer to it (by the nearest alone all of the sky round you was paled: SUNS, 2026-12-25).
  const light = (px) => px.reduce((n, c) => n + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), 0), got = [];
  for (const z of [-8, 8]) {
    const p = on(), [one] = p.stood; p.stood = [{ ...one, name: 'dark', making: { ...one.making, seed: 5, kind: 'dark', lamps: [] }, on: [], changes: false, x: 0, y: 0, z: -75 }, { ...one, name: 'bright', x: 0, y: 0, z: 75 }];
    p.camera = { ...p.camera, x: 0, y: 0, z }; p.settle(); got.push([light(p.px), p.Y.NEBULAE_SEEN.within, p.Y.NEBULAE_SEEN.sky]);
  }
  const [[dark, a, s], [bright, b, t]] = got; ok(a === 2 && b === 2 && s && t && bright > 0 && dark / bright > 0.75 && dark / bright < 1.25, `between a dark cloud and a bright one, in both: a step nearer to the dark the bright one has ${((100 * dark) / bright).toFixed(0)}% of the light it has a step nearer to it (75 to 125 allowed)`);
}
{ // In a dark cloud by itself: its faint veil is there wherever it would be were it not paled, and only fainter (paled before its dots are made it is too faint for any, and in patches).
  const got = []; for (const own of [2.6, 0]) { const p = on(); p.L.of('starfieldplus/nebula/march.ts').OWN = own; p.stood = p.stood.map((s) => ({ ...s, making: { ...s.making, kind: 'dark', lamps: [], sky: [0.3, 0.2, 0.1, 6000, 1] }, on: [], changes: false })); p.camera = { ...p.camera, x: 20, y: 0, z: -40 }; p.settle(); let [lit, light] = [0, 0]; for (const c of p.px) { const much = Math.max(0, (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255) - 15); lit += Number(much > 2); light += much; } got.push([lit / (W * H), light, p.Y.NEBULAE_SEEN.sky]); }
  const [[lit, light, a], [all, full, b]] = got; ok(a && b && all > 0.2 && lit > all * 0.9 && light < full * 0.45, `in a dark cloud its veil is on ${(lit * 100).toFixed(0)}% of the cells, ${(all * 100).toFixed(0)}% were it not paled, with ${((100 * light) / Math.max(1, full)).toFixed(0)}% of the light (45 at the most)`);
}
{ // THE WAY IN BY SINGLE TURNS OF THE WHEEL, and the pictures late: at no moment is a cloud's picture laid backwards or torn (it ran like wax from its skin on, on every flight, and tore in straight-edged holes on some: SHIPPER, 2026-12-25; his two ways).
  // (Listened to: which picture is laid, from where it was made, for whom. The one most of the cells have.)
  const { whole } = require('./NEBULA-LOOK/whole.cjs'), S = 150, got = [], ways = [];
  const fly = (name, stops, late, aside) => {
    const p = on(), T = p.L.of('starfieldplus/nebula/kept.ts'), was = T.lay, star = { x: 0.12 * S, y: 0.03 * S, z: 0.15 * S }; let said = []; p.how = { ...p.how, to: star };
    T.lay = (sheet, w, h, c, tiles, ex, ey, ez, least, most, first, every, how) => { if (tiles.length > 0 && most - least > 128) said.push({ c: { ...c }, tiles, made: [ex, ey, ez], full: how.full === true }); return was(sheet, w, h, c, tiles, ex, ey, ez, least, most, first, every, how); };
    const stand = (off, deg) => { const a = (deg * Math.PI) / 180, [x, z] = [off * S * Math.sin(a), -off * S * Math.cos(a)], l = Math.hypot(x, z), [fx, fz] = [-x / l, -z / l]; p.camera = { ...p.camera, x, y: 0, z, fx, fy: 0, fz, rx: fz, ry: 0, rz: -fx, ux: 0, uy: 1, uz: 0 }; };
    stand(3, aside); p.settle(); let [back, torn, far, frame] = [0, 0, 0, 0];
    const picture = () => { said = []; p.draw(); frame += 1; if (late > 0 && frame % late === 0) p.serve(1); if (frame % 5 !== 0) return; for (const q of said) { const got2 = whole({ lay: was }, W, H, q.c, q.tiles, q.made, q.full); if (got2 !== null) [back, torn] = [Math.max(back, got2.back), Math.max(torn, got2.torn)]; } };
    for (let k = 1; k <= 40; k += 1) { const t = k / 40; stand(3 + (stops[0] - 3) * t, aside * (1 - t)); picture(); }
    for (let n = 1; n < stops.length; n += 1) {
      for (let k = 1; k <= 120; k += 1) { const t = 1 - (1 - Math.min(1, k / 24)) ** 3; stand(stops[n - 1] + (stops[n] - stops[n - 1]) * t, 0); picture(); }
      // (Come to rest there, once what was asked for has come: how far off the place the sky round him was made for.)
      if (late > 0) { const sky = said.filter((q) => q.tiles[0].plane === 0).pop(); if (sky !== undefined) far = Math.max(far, Math.hypot(sky.c.x - sky.made[0], sky.c.y - sky.made[1], sky.c.z - sky.made[2]) / S); }
    }
    T.lay = was; got.push([back, torn, far]); ways.push(`${name}: ${(100 * back).toFixed(1)}% backwards, ${(100 * torn).toFixed(1)}% torn${late > 0 ? `, its sky made ${far.toFixed(2)} away` : ''}`);
  };
  const [A, B] = [[2.67, 2.15, 1.73, 1.4, 1.15, 0.95, 0.8, 0.68], [2.9, 2.37, 1.92, 1.56, 1.29, 1.07, 0.91, 0.78]];
  fly('from the side, none comes', A, 0, 58); fly('from the side, late', A, 70, 58); fly('straight in, late', B, 70, 0); fly('straight in, soon', B, 6, 0);
  ok(got.every(([back, torn, far]) => back < 0.035 && torn < 0.002 && far < 0.2), `the way in by single turns of the wheel, a cloud is laid whole however late its pictures come (3.5% backwards, 0.2% torn, 0.2 of its size away allowed; 6.5, 5.3 and 1.1 before the mend): ${ways.join('; ')}`);
}
{ // Straight in to its skin, where it is as wide as the picture and wider: it grows with every picture, and every row of it with it (as if it stood still they were gone over by turns, and it was combed in level hairs, 2026-12-25).
  const S = 150, got = [], light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
  for (const to of [1.22, 1.14, 1.05]) {
    const p = on(), at = (off) => { p.camera = { ...p.camera, x: 0, y: 0, z: -off * S }; }; at(to + 0.17); p.settle();
    for (let k = 1; k <= 14; k += 1) { at(k === 14 ? to : to + 0.17 - 0.012 * k); p.draw(); }
    // (Held against the same place come to in one leap, out and back: nothing in that is left of a picture before, and it is in the big dots of flying too.)
    const seen = p.px; at(to + 0.3); p.draw(); at(to); p.draw(); const whole = p.px; let [apart, all] = [0, 0];
    for (let k = 0; k < W * H; k += 1) { all += light(whole[k]); apart += Math.abs(light(seen[k]) - light(whole[k])); }
    got.push(apart / Math.max(1, all));
  }
  ok(got.every((q) => q < 0.05), `straight in to its skin every row is where it belongs: at 1.22, 1.14 and 1.05 of its sizes ${got.map((q) => `${(q * 100).toFixed(1)}%`).join(', ')} of its light is not (5 allowed)`);
}
{ // Off before both pictures for the way in are made: with the first of them there, from the right side, the cloud is a whole cloud all the way in, and no strip of an old picture from another side (cloud 284718271, 2026-12-25).
  // (Seen from one side; then you stand thirty of its sizes off on another; the helper answers so many times, then no more; and in you roll.)
  const S = 150, got = []; let drawn = true; const lit = (px) => px.reduce((n, c) => n + Number(c !== 0), 0);
  const stand = (p, x, z) => { const l = Math.hypot(x, z), [fx, fz] = [-x / l, -z / l]; p.camera = { ...p.camera, x, y: 0, z, fx, fy: 0, fz, rx: fz, ry: 0, rz: -fx, ux: 0, uy: 1, uz: 0 }; };
  for (const answers of [1, 2, 3]) {
    // (And of its right side: a picture from another is laid whole since the cloud no longer runs like wax, and is another cloud's look all the same. Listened to: how far aside of you the one most of the cells have was made, as a cosine.)
    const p = on(), KT = p.L.of('starfieldplus/nebula/kept.ts'), was = KT.lay; let side = 1;
    KT.lay = (sheet, w, h, c, tiles, ex, ey, ez, least, most, first, every, how) => { if (tiles.length > 0 && tiles[0].plane > 0 && most - least > 128) side = (c.x * ex + c.y * ey + c.z * ez) / Math.max(1e-9, Math.hypot(c.x, c.y, c.z) * Math.hypot(ex, ey, ez)); return was(sheet, w, h, c, tiles, ex, ey, ez, least, most, first, every, how); };
    let wrong = 1;
     p.how = { ...p.how, to: { x: 0.2 * S, y: 0, z: 0 } };
    // (No farther than this, or it is smaller than a cell and a half and not drawn at all; nor on the other side smaller than two and a half, or nothing is made ready for it.)
    stand(p, 48 * S, 0); p.settle(); drawn = drawn && lit(p.px) > 0;
    stand(p, 0, -30 * S); const before = p.Y.NEBULAE_SEEN.looks;
    for (let k = 0; k < 900 && p.Y.NEBULAE_SEEN.looks - before < answers; k += 1) { p.draw(); if (k % 6 === 5) p.serve(1); }
    let least = Infinity, where = 0;
    for (let k = 0; k <= 110; k += 1) { const off = 30 * (3 / 30) ** (k / 110); stand(p, 0, -off * S); p.draw(); if (off > 9 || k % 8 !== 0) continue;
      const q = on(); q.how = { ...q.how, to: p.how.to }; stand(q, 0, -off * S); for (let m = 0; m < 160; m += 1) { q.draw(); q.serve(); } const share = lit(p.px) / Math.max(1, lit(q.px)); wrong = Math.min(wrong, side); if (share < least) [least, where] = [share, off]; }
    KT.lay = was; got.push([least, where, wrong]);
  }
  ok(drawn && got.every(([s, , c]) => s > 0.6 && c > 0.7), `off before its pictures are all made, a cloud is whole and shows its right side on the way in: with one, two and three answers of the helper it has at the least ${got.map(([s, o, c]) => `${(s * 100).toFixed(0)}% (${o.toFixed(1)} off; ${((Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI).toFixed(0)} degrees aside)`).join(', ')} of the cells it should have (60 asked, and 45 degrees at the most)`);
}
{ // Through a dark cloud on your way to a star far beyond it, with only its picture from outside: what is behind you hides nothing, and what is right before your eye next to nothing.
  const p = on(); p.stood = p.stood.map((s) => ({ ...s, making: { ...s.making, kind: 'dark', lamps: [] }, on: [], changes: false })); p.how.to = { x: 0, y: 0, z: 4000 }; p.camera = { ...p.camera, y: 0, z: -400 }; p.settle();
  const seen = () => { p.draw(); let [sum, n] = [0, 0]; for (let y = 5; y < H; y += 6) for (let x = 5; x < W; x += 6) { sum += p.Y.throughNebulae(p.sky, W, H, x + 0.5, y + 0.5, 4000); n += 1; } return sum / n; };
  p.camera = { ...p.camera, z: -170 }; const before = seen(); let amid = 1; for (const z of [-90, -75, -60]) { p.camera = { ...p.camera, z }; amid = Math.min(amid, seen()); }
  // (Asked where its picture is still before you: past its middle it is behind you, and nothing is laid.)
  ok(p.Y.NEBULAE_SEEN.sky === false && before < 0.75 && amid > before * 1.1, `through a dark cloud to a star beyond it: the sky before you keeps ${(before * 100).toFixed(0)}% of its light just outside it, and no less than ${(amid * 100).toFixed(0)}% on the way to its middle`);
}
{ // A sun behind the dust is dimmed by it, one before it is not. (From six of its sizes off, 2.8 till 2026-12-24: a dark cloud you stand close to you see into, so it is paler there.)
  const p = on(); p.stood = p.stood.map((s) => ({ ...s, making: { ...s.making, kind: 'dark', lamps: [] }, on: [], changes: false })); p.camera = { ...p.camera, z: -900, y: 0 }; p.settle();
  let [behind, front, edge] = [1, 1, 1]; for (let y = 10; y < H - 10; y += 2) for (let x = 20; x < W - 20; x += 2) { behind = Math.min(behind, p.Y.throughNebulae(p.sky, W, H, x + 0.5, y + 0.5, 1800)); front = Math.min(front, p.Y.throughNebulae(p.sky, W, H, x + 0.5, y + 0.5, 100)); edge = Math.min(edge, p.Y.throughNebulae(p.sky, W, H, 1, y + 0.5, 1800)); }
  ok(behind < 0.2 && front === 1 && edge === 1, `a sun behind a dark cloud keeps ${(behind * 100).toFixed(0)}% of its light at the least, one before it ${front * 100}%, one beside it ${edge * 100}%`);
  // From within, the one sky round you: asked of it is what is drawn from it.
  p.camera = { ...p.camera, z: -60 }; let [asked, drawn2, n] = [0, 0, 0]; const T = p.L.of('starfieldplus/nebula/kept.ts'), c = p.camera, frames = T.within(() => 60).map((f, k) => ({ ...f, near: new Float32Array(4), kw: 2, kh: 2, over: new Int32Array(f.w * f.h).fill(((k * 4 + 7) << 24) | 1), under: new Int32Array(f.w * f.h) })), sheet = new Int32Array(W * H);
  const own = frames.map((f, k) => ({ ...f, near: new Float32Array(4), kw: 2, kh: 2, over: new Int32Array(3600).fill(k + 1), under: new Int32Array(3600).fill(k + 1) })), cam = { ...c, x: 0, y: 0, z: 0 }; T.lay(sheet, W, H, cam, own, 0, 0, 0, 0, 256);
  for (let y = 3; y < H; y += 7) for (let x = 3; x < W; x += 7) { const k = (sheet[y * W + x] & 0xffffff) - 1; if (k < 0) continue; n += 1; asked += Number(Math.abs(T.hiddenAt(W, H, cam, frames, 0, 0, 0, x + 0.5, y + 0.5) * 255 - (k * 4 + 7)) < 0.01); drawn2 += 1; }
  ok(n > 100 && asked / drawn2 > 0.97, `from within, what is asked for a sun is the tile it is seen through: ${asked} of ${drawn2} places`);
}
{ // AND IN EVERY CORNER IT KEEPS ITS SHAPE: made from afar or from close by, and a third of a radian round it; as you come in, from nearly two sizes off to within its skin (where SHIPPER's flights 1, 2, 5 and 9 had gas in boxes with bright rims).
  const p = on(), T = p.L.of('starfieldplus/nebula/kept.ts'), HP = p.L.of('starfieldplus/nebula/helper.ts'), { shape } = require('./NEBULA-LOOK/whole.cjs'), got = []; let said = null, id = 0;
  const helper = HP.makeHelper((m) => { if (m.tiles !== undefined) said = m; }, () => 0), from = (far, round) => [far * Math.sin(round) * Math.sqrt(1 - 0.0144), far * 0.12, -far * Math.cos(round) * Math.sqrt(1 - 0.0144)];
  const eye = (at) => { const l = Math.hypot(...at), [fx, fy, fz] = at.map((v) => -v / l), r = Math.hypot(fx, fz), [rx, rz] = [fz / r, -fx / r]; return { x: at[0], y: at[1], z: at[2], fx, fy, fz, rx, ry: 0, rz, ux: fy * rz, uy: fz * rx - fx * rz, uz: -fy * rx, focal: 170 }; };
  for (const seed of [3, 27]) for (const [made, seen] of [[5, [1.94, 1.3, 0.91]], [1.7, [1.3, 1.08, 0.91]]]) {
    const at = from(made, 0.35), block = { name: `corner${seed}`, side: 56, making: { kind: 'birth', seed, along: 0.5, long: 1.5, thick: 0.5, dusty: 1, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }, { x: -0.3, y: -0.1, z: 0.2, heat: 0.8, power: 0.7 }] } };
    said = null; helper.take({ type: 'look', id: (id += 1), parts: [{ block, age: 0.4, on: [true, true], x: at[0], y: at[1], z: at[2], size: 1 }], frames: [T.outside(...at, 200)], inks: { eye: p.how.eye, ground: p.how.ground ?? 0, expose: 1 }, long: 1 }); for (let k = 0; k < 1e6 && said === null; k += 1) helper.goOn();
    for (const off of seen) got.push([made, off, shape(T, 300, 162, eye(from(off, 0)), said.tiles, at, off < 1)]);
  }
  ok(got.length === 12 && got.every(([, , bad]) => bad < 0.05), `a cloud's picture from outside keeps its shape in every corner as you come in: in the worst one ${got.map(([made, off, bad]) => `${(bad * 100).toFixed(0)}% (made ${made} off, seen ${off})`).join(', ')} is out of shape (5 allowed)`);
}
{ // ONE BUILD: whatever is laid on a way in, from outside and round you, bent or not, is an eye and tiles of one build each (one of another, and the browser throws the quick code for all of it away in the middle of a picture).
  const S = 150, p = on(), T = p.L.of('starfieldplus/nebula/kept.ts'), was = T.lay, seen = { out: 0, round: 0, eyes: new Set(), tiles: new Set() }; p.how = { ...p.how, to: { x: 0.12 * S, y: 0.03 * S, z: 0.15 * S } };
  // (And what bending needs of a picture is made by the helper, and none of it on the page.)
  let most = 0; const step = () => { const had = T.LEVELS.made; p.draw(1 / 20); most = Math.max(most, T.LEVELS.made - had); p.serve(); };
  p.settle(); T.lay = (sheet, w, h, c, tiles, ...more) => { seen[tiles.length > 1 ? 'round' : 'out'] += 1; seen.eyes.add(`${c.constructor.name} ${Object.keys(c).join(',')}`); for (const t of tiles) seen.tiles.add(`${t.constructor.name} ${Object.keys(t).join(',')}`); return was(sheet, w, h, c, tiles, ...more); };
  for (let off = 3; off > 0.4; off -= 0.02) { p.camera = { ...p.camera, x: 0, y: 0, z: -off * S }; step(); }
  for (let k = 0; k < 400; k += 1) step(); for (let off = 0.4; off < 3; off += 0.02) { p.camera = { ...p.camera, z: -off * S }; step(); } T.lay = was;
  // (Five for each picture from outside, and there are at least two on this way.)
  ok(most === 0 && T.LEVELS.made >= 10, `on a way in, a rest and the way out at the most ${most} levels of a picture's depths are made in one drawing (none: they come with the picture, ${T.LEVELS.made} of them made by the helper)`);
  ok(seen.out > 20 && seen.round > 5 && seen.eyes.size === 1 && seen.tiles.size === 1, `all that is laid on a way in is of one build: ${seen.eyes.size} of eyes, ${seen.tiles.size} of tiles, in ${seen.out} layings from outside and ${seen.round} from within (1 and 1)`);
}
{ // A picture bent less than your way asks is worked out once for all its rows: but you are one object filled anew each picture, and it has to follow a tilt and a window made larger on the spot too (it kept the old ones till you moved: SHIPPER read it, 2026-12-25).
  const p = on(), T = p.L.of('starfieldplus/nebula/kept.ts'), got = [];
  for (const [name, z, aside] of [['from another side', 3, 0.7], ['from its skin', 0.9, 0]]) {
    const eye = { ...p.camera, x: 0, y: 0, z: -z }, from = [3 * Math.sin(aside), 0, -3 * Math.cos(aside)], dots = Int32Array.from({ length: 1600 }, (_, n) => (0xff000000 | (n + 1)) >> 0), tiles = [{ ...T.outside(...from, 40), under: dots, over: dots, near: new Float32Array(4), kw: 2, kh: 2 }];
    const laid = (c) => { const sheet = new Int32Array(W * H); T.lay(sheet, W, H, c, tiles, ...from, 0, 256); return sheet; }, unlike = (a, b) => a.reduce((n, q, k) => n + (q === b[k] ? 0 : 1), 0);
    const first = laid(eye), [s, k] = [Math.sin(0.4), Math.cos(0.4)], { rx, ry, rz, ux, uy, uz, focal } = eye, turns = [() => Object.assign(eye, { focal: focal * 1.3 }), () => Object.assign(eye, { focal, rx: rx * k + ux * s, ry: ry * k + uy * s, rz: rz * k + uz * s, ux: ux * k - rx * s, uy: uy * k - ry * s, uz: uz * k - rz * s })];
    // (Laid once before each turn: the one laid fresh to compare with has taken the kept one's place, and the turn after it was right by that alone.)
    for (const turn of turns) { laid(eye); turn(); const now = laid(eye), fresh = laid({ ...eye }); got.push([name, unlike(now, fresh), unlike(fresh, first)]); }
  }
  ok(got.every(([, off, other]) => off === 0 && other > 500), `a bent picture follows a wider window and a tilted head on the spot: ${got.map(([name, off, other]) => `${name} ${off} cells wrong of ${other} that change`).join(', ')} (0 allowed)`);
}
{ // Thin dust before a bright cloud: it dims it, and leaves no black specks in it.
  const p = on(), T = p.L.of('starfieldplus/nebula/kept.ts'), cam = { ...p.camera, x: 0, y: 0, z: -3 }, f = T.outside(0, 0, -3, 40), put = (under, over) => ({ ...f, under: new Int32Array(1600).fill(under), near: new Float32Array(4), kw: 2, kh: 2, over: new Int32Array(1600).fill(over) }), sheet = new Int32Array(W * H);
  const light = (hides) => { sheet.fill(0); T.lay(sheet, W, H, cam, [put(0x6040c0, 0x6040c0)], 0, 0, -3, 0, 256); T.lay(sheet, W, H, cam, [put(0, hides << 24)], 0, 0, -3, 0, 256); const lit = Array.from(sheet, (c) => c & 255).filter((_, n) => Math.abs((n % W) - W / 2) < 18 && Math.abs(Math.floor(n / W) - H / 2) < 18); return [Math.min(...lit), Math.max(...lit)]; };
  const [[a, b], [c, d]] = [light(26), light(200)]; ok(a === b && c === d && a > 160 && a < 192 && c < 60 && c > 20, `dust that hides a tenth leaves a bright cloud behind it at ${a} to ${b} of 192 everywhere, dust that hides most at ${c} to ${d}`);
}
{ // The same on a page with a colour of its own: what is seen through the dust is never darker than the page, in any of its colours.
  const p = on(), T = p.L.of('starfieldplus/nebula/kept.ts'), page = 0x201410, cam = { ...p.camera, x: 0, y: 0, z: -3 }, f = T.outside(0, 0, -3, 40), put = (under, over) => ({ ...f, under: new Int32Array(1600).fill(under), near: new Float32Array(4), kw: 2, kh: 2, over: new Int32Array(1600).fill(over) }), how = { light: 1, hides: 1, ground: page, big: 0 };
  let [under, cells] = [0, 0]; const px = new Uint32Array(W * H);
  for (const hides of [30, 120, 180, 250]) for (const [low, high] of [[0, 0], [0, 0x241816], [0x241816, 0x4a2830]]) { const sheet = new Int32Array(W * H); for (const tile of [put(0x2a1a18, 0x2a1a18), put(low | (128 << 24), high | (hides << 24))]) T.lay(sheet, W, H, cam, [tile], 0, 0, -3, 0, 256, 0, 1, how); px.fill(0); T.putSheet(px, sheet); for (const c of px) if ((c & 0xffffff) !== 0) { cells += 1; if ([0, 8, 16].some((s) => ((c >>> s) & 255) < ((page >>> s) & 255))) under += 1; } }
  // (The theme just changed: both pictures still a black page's.)
  const sheet = new Int32Array(W * H); for (const tile of [put(0x020202, 0x020202), put(0x040404, 0x040404 | (200 << 24))]) T.lay(sheet, W, H, cam, [tile], 0, 0, -3, 0, 256, 0, 1, how); ok(sheet.every((c) => c >= 0 && c < 0x02000000), 'just after the theme changes, pictures of the old page make no colour that is none');
  ok(cells > 1000 && under === 0, `one cloud before another on a tinted page: ${under} of ${cells} cells are darker than the page`);
}
{ // Paused between two ticks, and flown a step aside: a picture from there is still asked for, once.
  const p = on(); p.settle(); for (let k = 1; k <= 90; k += 1) { p.f = 0.4 + (k * 0.006) / 512 * 3; p.draw(); p.serve(); } for (let k = 0; k < 400; k += 1) { p.draw(); p.serve(); }
  // (Farther than before NEBULA BODY's way of laying: a small step needs no new picture now.)
  const before = p.Y.NEBULAE_SEEN.looks; p.camera = { ...p.camera, x: 50 }; for (let k = 0; k < 900; k += 1) { p.draw(); p.serve(); } const after = p.Y.NEBULAE_SEEN.looks; for (let k = 0; k < 600; k += 1) { p.draw(); p.serve(); }
  ok(after > before && after - before <= 4 && p.Y.NEBULAE_SEEN.looks === after, `paused between two ticks and moved aside: ${after - before} new pictures, and then ${p.Y.NEBULAE_SEEN.looks - after}`);
}
{ // A cloud behind you is let go after a while, and not asked for again and again while your back is to it.
  const p = on(); p.settle(); const c = p.camera; p.camera = { ...c, fz: -1, rx: -1 }; for (let k = 0; k < 1500; k += 1) { p.draw(); p.serve(); } const looks = p.Y.NEBULAE_SEEN.looks; for (let k = 0; k < 1500; k += 1) { p.draw(); p.serve(); } const more = p.Y.NEBULAE_SEEN.looks - looks;
  p.camera = c; p.settle(); ok(more === 0 && p.lit() > 0.1, `with your back to a cloud for 50 s: ${more} pictures made of it in the last 25, and it is there when you turn round`);
}
{ // The galaxy left in the middle of a flight, a cloud half made: the helper is let go, and its memory with it.
  let ended = 0; const p = on(), real = globalThis.setTimeout; let ran = null; globalThis.setTimeout = (f, ms) => { ran = f; return real(() => {}, 0); };
  try { const h = p.HP.createHelper(() => { const w = p.worker(), end = w.terminate; w.terminate = () => { ended += 1; end.call(w); }; return w; }, { now: () => 0 }); h.make({ name: 'q', side: 16, making: p.stood[0].making }, () => {}); ran(); const early = ended; h.hush(true); ran(); ended = early * 10 + ended; } finally { globalThis.setTimeout = real; }
  ok(ended === 1, `left with a cloud half made: not let go while it is made, let go once it was told to rest (${ended === 1 ? 'so' : ended})`);
}
{ // The helper's deal is the page's own.
  const p = on(), { L } = p, S = L.of('cyclical/structure.ts'), P = L.of('cyclical/places.ts'), SL = L.of('cyclical/sun-lives.ts'), GT = L.of('cyclical/gas-there.ts'), N = L.of('cyclical/nebula-deal.ts');
  const g = S.homeBuilt(P.HOME_HEART), lives = SL.standInLives(g.systems, g.portrait.field, 0.25, 0.42); let all = null;
  const { kind, seed, radius } = g.portrait.field;
  const h = p.HP.createHelper(p.worker, { now: () => 0 }); h.deal({ field: { kind, seed, radius, stage: 'young' }, suns: g.systems.map(({ x, y, z, heat, mass }) => ({ x, y, z, heat, mass })), from: lives.from, to: lives.to, lives: g.systems.map((_, k) => lives.of(k)), seed }, (d) => { all = d; }); const began = real.now(); p.serve(); console.log(`     (a galaxy's clouds dealt, in one go: ${(real.now() - began).toFixed(0)} ms)`);
  const F = L.of('cyclical/field.ts').fieldFor(kind, seed, radius, 'young'), at = (l) => JSON.stringify(l.filter((n) => ['birth', 'dark', 'reflection'].includes(n.kind)));
  const gas = GT.standInGas(F, lives, g.systems.length); ok(all !== null && at(N.standingAt(all, g.systems, gas, 0.4)) === at(N.nebulaeAt(g.systems, gas, seed, lives, 0.4)), 'which clouds stand, worked out by the helper, is what the page would work out itself');
}
{ // BODY EDITOR: a system an edit has set loose is marked gone to what moves things, but its sun is there and shines: its cloud stays lit. One that is gone lights nothing.
  const p = on(), { L } = p, S = L.of('cyclical/structure.ts'), P = L.of('cyclical/places.ts'), W0 = L.of('starfieldplus/powers.ts'); let source = null; p.Y.standNebulae = (_sky, s) => { source = s; };
  const g = S.homeBuilt(P.HOME_HEART), sky = { systems: g.systems, portrait: g.portrait, sb: { how: new Uint8Array(g.systems.length) } }; L.of('cyclical/nebula-hookup.ts').joinNebulae(sky, 0.4, true, null);
  const h = p.HP.createHelper(p.worker, { now: () => 0 }); source(h); p.serve();
  const burn = () => { const all = source(h).clouds.flatMap((c) => c.on); return [all.filter(Boolean).length, all.length]; };
  const [whole, suns] = burn(); sky.sb.how.fill(W0.GONE); const [none] = burn(); sky.sb.loose = new Map(g.systems.map((_, k) => [k, {}])); const [loose] = burn();
  ok(suns > 0 && whole === suns && none === 0 && loose === suns, `the ${suns} suns in clouds: ${whole} burn, ${none} once they are gone, ${loose} while an edit has them off their rails`);
}
console.log(bad === 0 ? 'nebulae live: all held' : `nebulae live: ${bad} FAILED`);
process.exit(bad === 0 ? 0 : 1);
