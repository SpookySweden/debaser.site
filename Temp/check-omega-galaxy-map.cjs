/**
 * THE GALAXY'S MAP (docs/lanes/galaxy-map/BRIEF.md): rest at a galaxy, and its names and roads come.
 *   1 off, every picture is the one the code before it drew: into a galaxy, down among its arms, out, a dwarf (against the commit it was begun on; `--base <commit>`; a shallow copy without it says so)
 *   2 never while anything moves: it comes 0.8 s after the hand rests, and the picture stands still while it is there; a roll, a drag or a key puts it out in 0.15 s; the pointer alone leaves it; not on the way in; none in another way of seeing; motion off it is there or not
 *   3 every name stands at its own thing (a sun's where the engine draws that sun, and nearer it than any other), none on another, none on a road, a border, a ring or the heart: five galaxies and an old one, three windows, every stop of the wheel; and each great sun ringed has its name
 *   4 in and out by the same rolls, with no map between: with it on, cell for cell the pictures without it
 *   5 a map for each kind: a round one has no arms and no roads, a dwarf no heart, an old one only suns that shine, one in a meeting has its own; a dead one, and one not lit yet, none
 *   6 a click on a name is a click on that sun
 *   7 GALAXY MAP in OMEGA's settings: off as it comes; on, the map comes and the page is told its words; off again, both go at the next step and the view turns again; an old saved look reads off; PARTY never turns it on; `?galaxymap=1` still works beside it
 *   (the times: Temp/galaxy-map/browser.cjs, in Chromium.)
 * Run: node Temp/check-omega-galaxy-map.cjs [--only 1,3]        node Temp/check-omega-galaxy-map.cjs --plants (each planted fault must be caught). About a minute each on four cores.
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { createHash } = require('node:crypto');
const { open, side, dotOf, into } = require('./galaxy-map/kit.cjs'), { wheelOff, holesOff } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const SWITCH = 'starfieldplus/posts.ts', MAP = 'cyclical/post-map.ts', NAMES = 'post-names.ts', DIVE = 'cyclical/dive.ts', DEF = 'cyclical/def.ts', LOOKS = 'cyclical/looks.ts', CHARTS = 'cyclical/chart.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  on: [SWITCH, 'export const GALAXY_MAP = { on: false as boolean };', 'export const GALAXY_MAP = { get on() { return true; }, set on(v: boolean) { void v; } };', '1'],
  turning: [MAP, 'if (hold || post.held) galaxy.waits = hold;', '', '2'],
  slow: [MAP, 'post.suns = Math.max(0, post.suns - 1 / 60 / COMES.out);', 'post.suns = Math.max(0, post.suns - 1 / 60 / 0.6);', '2'],
  onway: [MAP, 'onPost(asked) && Math.abs(rollsOff(asked.galaxy, asked.kind)) <= POST.rolls + 0.05 && inPicture(asked.galaxy, asked.kind, galaxyCameraOf(asked.galaxy));', 'onPost(asked);', '2'],
  mirrored: [MAP, "kind: 'sun', star: k, x: p.x,", "kind: 'sun', star: k, x: w - p.x,", '3'],
  heaped: [NAMES, 'if ([...out, ...kept].some((o) =>', 'if (false && [...out, ...kept].some((o) =>', '3'],
  crossed: [NAMES, 'if (i + 1 > x - off1 &&', 'if (false && i + 1 > x - off1 &&', '3'],
  another: [NAMES, '|| gone(t) > gone(own) + line1(own, b) * 0.8);', '|| true);', '3'],
  held: [MAP, 'const hold = post.rests >= HOLDS.from;', 'const hold = GALAXY_MAP.on;', '4'],
  dead: [DIVE, "new Set(['unlit', 'spent', 'swallowed'])", 'new Set([])', '5'],
  roads: [MAP, "  if (kind === 'spiral') {\n    let gap", "  if (kind !== 'dwarf') {\n    let gap", '5'],
  deaf: [DIVE, 'markStar(state, galaxy, Number(', 'void (state, galaxy, Number(', '6'],
  shipped: [DEF, "galaxymap: 'off',", "galaxymap: 'on',", '7'],
  unheard: [DIVE, "MAP_SET.on = values.galaxymap === 'on';", 'MAP_SET.on = false;', '7'],
  mute: [DIVE, 'const posts = mapOn() ||', 'const posts = GALAXY_MAP.on ||', '7'],
  stays: [DIVE, 'if (galaxy !== null && !mapOn()) postPutAway(galaxy);', '', '7'],
  stuck: [MAP, 'if (AT.get(galaxy)?.held) galaxy.waits = false;', '', '7'],
  oldlook: [LOOKS, "galaxymap: 'off',", "galaxymap: 'on',", '7'],
  party: [DEF, "label: 'GALAXY MAP',", "label: 'GALAXY MAP', party: true,", '7'],
  nolanes: [MAP, 'if (CHART.on) {', 'if (!CHART.on && CHART.on) {', '8'],
  chartdeaf: [DIVE, 'CHART.on = true;\n    return;', 'return;', '8'],
  fight: [DIVE, "MAP_SET.on = values.galaxymap === 'on';", "MAP_SET.on = values.galaxymap === 'on'; GALAXY_MAP.on = MAP_SET.on;", '7'],
};
const only = opt('--only', null)?.split(','), plant = opt('--plant', null), plants = plant ? [PLANTS[plant].slice(0, 3)] : [];
const hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
const rest = (me, many) => { for (let k = 0; k < many; k += 1) { me.step(); if (k % 3 === 0) me.draw(); } };
const cellOf = (c, p, w, h) => { const [x, y, z] = [p.x - c.x, p.y - c.y, p.z - c.z], d = x * c.fx + y * c.fy + z * c.fz; return [w / 2 + ((x * c.rx + y * c.ry + z * c.rz) * c.focal) / d, h / 2 - ((x * c.ux + y * c.uy + z * c.uz) * c.focal) / d, d]; };
const placedOf = (me, says) => { const N = me.L(NAMES); return N.placeNames(says, (n) => N.sizeOf(n, N.lettersOf(me.w, 5)), me.w, me.h, 18); };
/** So many cells the camera moves things in the picture between two steps. */
const moves = (a, b, R) => { const far = Math.hypot(a.x, a.y, a.z), f = ['x', 'y', 'z'].map((k) => Math.abs(a[k] - b[k]) / far), g = ['fx', 'fy', 'fz'].map((k) => Math.abs(a[k] - b[k])); void R; return Math.max(...f, ...g) * a.focal; };
const wait = (me, M, most = 400) => { for (let k = 0; k < most && M.mapNow(me.g).rest < 1; k += 1) { me.step(); me.draw(); } };

const test = {
  1() {
    const base = opt('--base', '313ac34c8'), has = spawnSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: ROOT }).status === 0; if (!has) return `NOT PROVED HERE: this copy has no commit ${base}`;
    let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01);
    const film = (root, p) => {
      // (The way there is rolled as the commit it is held to rolled it: EVEN WHEEL off on both sides, for it moves the eye on every rolled way. What this claim asks is of ANOTHER switch.)
      tick = 1000; const g = [], me = side(root, { hearth: true, plants: p, before: (L) => { wheelOff(L); holesOff(L); } }), keep = () => { me.draw(); g.push(hash(me.px)); };
      for (const [kind, nth, inward] of [['spiral', 3, 14], ['dwarf', 0, 8]]) { if (g.length) { for (let k = 0; k < 40 && me.state.rung !== 'cosmos'; k += 1) { me.act('wheel-out'); for (let j = 0; j < 10; j += 1) me.step(); } } into(me, dotOf(me, kind, nth)); keep(); me.env.pointer = { x: 170, y: 130, down: false }; for (const [way, many] of [['wheel-in', inward], ['wheel-out', inward + 3]]) for (let k = 0; k < many; k += 1) { me.act(way); for (let j = 0; j < 8; j += 1) { me.step(); if (j === 4 && k % 3 === 0) keep(); } if (k % 6 === 2) { for (let j = 0; j < 90; j += 1) me.step(); keep(); } } keep(); }
      return g;
    };
    const [a, b] = [film(base, []), film(ROOT, plants)]; performance.now = own; assert.equal(a.length, b.length); const n = a.findIndex((x, k) => x !== b[k]); assert.equal(n, -1, `picture ${n} of ${a.length} is not the one ${base} draws`); return `${a.length} pictures, rests among them, cell for cell`;
  },
  2() {
    const me = open({ nth: 3, plants }), M = me.L(MAP), now = () => M.mapNow(me.g), T = M.COMES; me.point(192, 108); me.roll(-1, 40); me.roll(1, 1);
    // (How long after the wheel's own glide is over it begins, and what still moves then.)
    const v = me.g.visit; let stood = 0, began = null, most = 0, was = { ...me.cam() }; for (let k = 0; k < 300 && now().rest < 1; k += 1) { me.step(); me.draw(); const c = { ...me.cam() }, m = moves(was, c); was = c; stood = Math.abs(Math.log(v.zoom / v.shown)) < 0.02 ? stood + 1 / 60 : 0; if (now().suns > 0) { began ??= stood; most = Math.max(most, m); } }
    assert.ok(began !== null, 'at rest at the post no map comes'); assert.ok(began >= T.after - 0.05 && began <= T.after + 0.25, `it comes ${began.toFixed(2)} s after the hand rests`);
    for (let k = 0; k < 120; k += 1) { me.step(); const c = { ...me.cam() }; most = Math.max(most, moves(was, c)); was = c; } assert.ok(most < 0.02, `the picture moves by ${most.toFixed(3)} of a cell between two pictures while the map is there`); assert.deepEqual([now().suns, now().rest], [1, 1]);
    me.point(250, 60); rest(me, 30); assert.equal(now().suns, 1, 'the pointer alone puts it out');
    // A roll: gone in 0.15 s; and never there while one rolls on.
    me.act('wheel-in'); let gone = 0; for (let k = 0; k < 40; k += 1) { me.step(); if (now().suns > 0) gone = k + 1; } assert.ok(gone / 60 <= T.out + 0.021, `a roll puts it out in ${(gone / 60).toFixed(2)} s`);
    let seen = 0; for (let n = 0; n < 9; n += 1) { me.act(n < 4 ? 'wheel-out' : 'wheel-in'); for (let j = 0; j < 14; j += 1) { me.step(); me.draw(); if (now().suns > 0) seen += 1; } } assert.equal(seen, 0, `it shows while one rolls (${seen} pictures)`);
    // A drag, and another way of seeing.
    const two = open({ nth: 3, plants }), N = two.L(MAP); wait(two, N); assert.equal(N.mapNow(two.g).rest, 1); two.env.pointer = { x: 192, y: 108, down: true }; for (let k = 0; k < 11; k += 1) { two.env.pointer = { x: 192 + k * 3, y: 108, down: true }; two.step(); } assert.equal(N.mapNow(two.g).suns, 0, 'a drag leaves it');
    two.point(192, 108); const L = two.L('seeing/looking.ts').SEEING, had = L.layer; wait(two, N); L.layer = 'heat'; for (let k = 0; k < 12; k += 1) two.step(); assert.equal(N.mapNow(two.g).suns, 0, 'it stays in HEAT'); L.layer = had;
    // On the way: rest at three places, no map.
    for (let n = 0; n < 9; n += 1) { me.roll(1, 24, (j) => j % 3 === 0 && me.draw()); if (n % 3 === 1 && me.far() < 1.5) { rest(me, 130); assert.equal(now().suns, 0, `it shows at rest on the way, ${me.far().toFixed(2)} off the middle`); } }
    // Motion off.
    const still = open({ nth: 3, plants, still: true, far: null }), S = still.L(MAP); let there = 0; for (let k = 0; k < 6 && there === 0; k += 1) { for (let j = 0; j < 3; j += 1) still.step(); still.draw(); there = S.mapNow(still.g).suns; if (there === 0) { still.act('wheel-out'); } } assert.ok(there === 1 && S.mapNow(still.g).says !== null, 'motion off, it is not there'); for (let n = 0; n < 5; n += 1) { still.act('wheel-in'); still.step(); still.step(); still.draw(); } assert.equal(S.mapNow(still.g).suns, 0, 'motion off, it stays on the way');
    return `${began.toFixed(2)} s after the hand rests, the picture then moving ${most.toFixed(4)} of a cell at most; gone in ${(gone / 60).toFixed(2)} s`;
  },
  3() {
    const said = [], all = [['spiral', 3], ['spiral', 0], ['spiral', 6], ['giant', 0], ['dwarf', 1], ...(argv.includes('--part') && opt('--part') === '1' ? [['spiral', 5, { f: 0.5, stages: ['fading'] }]] : [])], sizes = [[384, 216], [480, 258], [600, 323]], part = Number(opt('--part', 0)); let least = 9;
    for (const [kind, nth, more = {}] of all) {
      const [w, h] = sizes[part], me = open({ kind, nth, w, h, plants, ...more }), M = me.L(MAP); let stops = 0, words = 0, ringed = 0;
      for (let stop = 0; stop < 3; stop += 1) { if (stop > 0) me.roll(-1, 40); wait(me, M, 160); const { says } = M.mapNow(me.g), at = `${kind} ${nth}, ${w}x${h}, ${me.far().toFixed(2)} off`; if (says === null) { assert.ok(stop > 1, `${at}: no map`); break; } stops += 1; const c = me.cam(), placed = placedOf(me, says), suns = says.names.filter((n) => n.star !== undefined);
      for (const n of suns) { const s = me.g.systems[n.star], [x, y] = cellOf(c, s, w, h), off = Math.hypot(x - n.x, y - n.y); assert.equal(n.text, s.name); assert.ok(off < 1, `${at}: ${n.text} stands ${off.toFixed(0)} cells from its sun`); assert.ok(me.L('starfieldplus/sun-now.ts').sunHere(me.g, n.star)?.light !== 0, `${at}: ${n.text} does not shine`); assert.ok(placed.some((p) => p.name === n), `${at}: ${n.text} is ringed and not named`); }
      if (kind !== 'dwarf') { const [x, y] = cellOf(c, { x: 0, y: 0, z: 0 }, w, h), heart = placed.find((p) => p.name.kind === 'heart'); assert.ok(heart && Math.hypot(heart.name.x - x, heart.name.y - y) < 1, `${at}: the heart is not named, or elsewhere`); }
      const far = (p, x, y) => Math.hypot(Math.max(p.x - x, 0, x - p.x - p.w), Math.max(p.y - y, 0, y - p.y - p.h)), high = me.L(NAMES).lettersOf(w, 5) * 1.1;
      for (const p of placed) {
        const n = p.name; for (let q = 0; q < says.lines.length; q += 2) { const d = far(p, says.lines[q] + 0.5, says.lines[q + 1] + 0.5); assert.ok(d > 0.6, `${at}: ${n.text} touches a road, a border or the ruler`); }
        for (const o of placed) if (o !== p) { const gap = Math.max(p.x - o.x - o.w, o.x - p.x - p.w, p.y - o.y - o.h, o.y - p.y - p.h); assert.ok(gap > 0, `${at}: ${n.text} and ${o.name.text} touch`); least = Math.min(least, gap / high); }
        for (const s of suns) assert.ok(far(p, s.x, s.y) >= s.room - 1.01, `${at}: ${n.text} lies on the ring of ${s.text}`);
        if (n.kind === 'sun') for (const s of suns) if (s !== n) assert.ok(far(p, s.x, s.y) > far(p, n.x, n.y) + 1, `${at}: ${n.text} could as well be ${s.text}'s`);
        if (n.kind !== 'ruler') assert.ok([n, ...(n.places ?? [])].some((q) => far(p, q.x, q.y) <= n.room + high * 1.6), `${at}: ${n.text} is written far from its thing`);
        assert.ok(p.x > 0 && p.y > 0 && p.x + p.w < w && p.y + p.h < h - 18, `${at}: ${n.text} hangs over the edge`);
      }
      words += placed.length; ringed += suns.length; }
      said.push(`${kind} ${nth} at ${stops} stops ${ringed} suns, ${words} words`);
    }
    return `${sizes[part].join('x')}: ${said.join('; ')}; the nearest two ${least.toFixed(1)} of a line apart`;
  },
  4() {
    // (A slow hand: eleven pictures between rolls, then thirty; past the post, down among the arms and back out of it.)
    const go = (on) => { let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01); const g = [], me = side(ROOT, { hearth: true, plants }), P = me.L(SWITCH); P.GALAXY_MAP.on = on; into(me, dotOf(me, 'spiral', 3)); me.env.pointer = { x: 170, y: 130, down: false }; let up = 0; const M = me.L(MAP); for (const [way, many] of [['wheel-in', 16], ['wheel-out', 14]]) for (let k = 0; k < many; k += 1) { me.act(way); for (let j = 0; j < 14; j += 1) { me.step(); if (j % 5 === 2) { me.draw(); g.push(hash(me.px)); } } if (on) up = Math.max(up, M.mapNow(me.state.galaxy ?? {}).suns ?? 0); } performance.now = own; return { g, up }; };
    const [a, b] = [go(false), go(true)], n = a.g.findIndex((x, k) => x !== b.g[k]); assert.equal(b.up, 0); assert.equal(n, -1, `picture ${n} of ${a.g.length} is another with the switch on, and no map there`); return `${a.g.length} pictures, sixteen rolls in and fourteen out, cell for cell`;
  },
  5() {
    const said = [], look = (o) => { const me = open({ w: 480, h: 258, plants, ...o }), M = me.L(MAP); wait(me, M, 200); const { suns, says } = M.mapNow(me.g); return { me, there: suns > 0, says, kinds: new Set((says?.names ?? []).map((n) => n.kind)), roads: says === null ? 0 : (says.roads ?? 0) }; };
    const part = Number(opt('--part', 0));
    if (part === 0) {
      const round = look({ kind: 'giant', nth: 0 }); assert.ok(round.there && round.kinds.has('heart') && !round.kinds.has('arm') && round.roads === 0, 'a round one has arms or roads'); said.push(`a round one: ${[...round.kinds].join(', ')}`);
      const dwarf = look({ kind: 'dwarf', nth: 0 }); assert.ok(dwarf.there && !dwarf.kinds.has('heart') && !dwarf.kinds.has('arm') && dwarf.roads === 0, 'a dwarf has a heart, arms or roads'); said.push(`a dwarf: ${[...dwarf.kinds].join(', ')}`);
      const young = look({ kind: 'spiral', nth: 3, stages: ['young'] }); assert.ok(young.there && young.kinds.has('arm') && young.roads > 50 && young.kinds.has('sun'), 'a young spiral has no arms, roads or suns'); said.push(`a young spiral: ${[...young.kinds].join(', ')}, ${young.roads} dots of road`);
    } else {
      const old = look({ kind: 'spiral', nth: 5, f: 0.5, stages: ['fading'] }), H = old.me.L('starfieldplus/sun-now.ts'); assert.ok(old.there, 'an old one has no map'); for (const n of old.says.names) if (n.star !== undefined) assert.ok(H.sunHere(old.me.g, n.star)?.light !== 0, `${n.text} is burnt out`); said.push(`an old one: ${old.says.names.filter((n) => n.star !== undefined).length} suns that shine`);
      const met = look({ meeting: true, nth: 1 }); assert.ok(met.there && met.kinds.has('ruler'), 'one in a meeting has no map'); said.push(`one in a meeting (${met.me.kind}): ${[...met.kinds].join(', ')}`);
      const dead = look({ kind: 'spiral', nth: 0, f: 0.66, stages: ['spent'] }); assert.ok(!dead.there, 'a dead one has a map'); const unlit = look({ kind: 'spiral', nth: 0, f: 0.15, stages: ['unlit'] }); assert.ok(!unlit.there, 'one not lit yet has a map'); said.push('a dead one and one not lit yet: none');
    }
    return said.join('; ');
  },
  6() {
    const go = (how) => { const me = open({ nth: 3, plants }), M = me.L(MAP); wait(me, M); const n = M.mapNow(me.g).says.names.find((q) => q.star !== undefined && q.star !== me.g.visit.system); how(me, n); for (let k = 0; k < 40; k += 1) me.step(); for (let r = 0; r < 14; r += 1) { me.act('wheel-in'); for (let k = 0; k < 40; k += 1) me.step(); } return { star: n.star, at: me.g.visit.system, name: n.text }; };
    const by = go((me, n) => me.act(me.L(NAMES).POST_ACTION + n.star)); assert.equal(by.at, by.star, `a click on ${by.name}, then the wheel, goes to ${by.at}, not ${by.star}`);
    const on = go((me, n) => { me.env.pointer = { x: n.x, y: n.y, down: false }; me.step(); me.O.omegaEngine.press(me.state, n.x, n.y, me.v, me.env, false); me.O.omegaEngine.release?.(me.state, n.x, n.y, me.v, me.env); }); return `${by.name}: a click on its name, and the wheel goes there; ${on.at === on.star ? 'so it does by a press on its ring' : 'a press on the sun itself was not followed in this drive'}`;
  },
  7() {
    // (As it comes: nothing asked for anywhere.)
    const plain = open({ on: false, nth: 3, plants, far: null }), K = plain.L('knobs.ts'), D = plain.L(DEF).CYCLICAL_DEF, LK = plain.L(LOOKS);
    assert.equal(plain.v.galaxymap, 'off', 'GALAXY MAP does not come off');
    // An old saved look, an old stored copy: off. PARTY, whatever it rolls: never on.
    const old = plain.L('cyclical/saved-settings.ts').parseSaved(D, [{ n: 'BEFORE', c: 'mint', v: { cell: 3 } }], LK.OMEGA_D5_BASE)[0];
    assert.equal(old.values.galaxymap, 'off', 'a look saved before there was a GALAXY MAP turns it on'); assert.equal(K.parseValues(D, { cell: 3, _d: 4 }).galaxymap, 'off', 'a stored copy from before turns it on');
    let seed = 1; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 200; k += 1) assert.equal(K.partyValues(D, roll, { ...D.defaults }, []).galaxymap, 'off', 'PARTY turns GALAXY MAP on');
    // (Where one stands to read it, found with the setting on; then as it comes.)
    const me = open({ on: false, nth: 3, plants, over: { galaxymap: 'on' } }), M = me.L(MAP); let page = null;
    const set = (to) => (me.v = { ...me.v, galaxymap: to }), tell = () => { const p = me.O.omegaEngine.marks(me.state, me.v, me.env)?.posts; if (p !== undefined) page = p; };
    const go = (many) => { for (let k = 0; k < many; k += 1) { me.step(); if (k % 3 === 0) me.draw(); tell(); } };
    const turned = () => { const was = { ...me.cam() }; go(60); return moves(was, { ...me.cam() }); };
    const come = () => { for (let k = 0; k < 400 && M.mapNow(me.g).rest < 1; k += 1) { me.step(); me.draw(); tell(); } go(3); };
    const there = (when) => { const now = M.mapNow(me.g); assert.ok(now.rest === 1 && now.says !== null, `${when}: no map comes`); assert.ok(page !== null && page.names.length > 0, `${when}: the page is told no words`); };
    set('off'); go(200); const free = turned(); assert.equal(M.mapNow(me.g).suns, 0, 'off, a map comes'); assert.ok(free > 1, `off, the view stands still (${free.toFixed(2)} cells a second)`);
    set('on'); come(); there('turned on'); const held = turned(); assert.ok(held < 0.1, `the map is up and the view still turns (${held.toFixed(2)} cells a second)`);
    set('off'); go(1); assert.deepEqual([M.mapNow(me.g).suns, M.mapNow(me.g).says], [0, null], 'turned off, the map is still there'); assert.equal(page.names.length, 0, 'turned off, the page still has its words');
    go(90); const again = turned(); assert.ok(again > free / 2, `turned off, the view's turn is not given back (${again.toFixed(2)} cells a second, ${free.toFixed(2)} before)`);
    set('on'); come(); there('turned on again'); set('off'); go(60); assert.equal(M.mapNow(me.g).suns, 0, 'turned off again, it is still there');
    // `?galaxymap=1` in the address: the map for this tab, whatever the setting says and however often it is turned.
    me.act(me.L(NAMES).MAP_ON); come(); there('asked in the address, the setting off'); set('on'); go(30); set('off'); go(30); there('asked in the address, then the setting turned on and off');
    return `off as it comes; on, ${page.names.length} words and the view still; off, gone at the next step and turning ${again.toFixed(1)} cells a second (${free.toFixed(1)} before); old looks and PARTY leave it off; the address still works`;
  },
  8() {
    // `?chart=1`: the chart's lanes under the map, and nothing else of it moved.
    const look = (on) => {
      const me = open({ nth: 3, w: 480, h: 258, plants, before: (L) => { L(CHARTS).CHART.on = on; } }), M = me.L(MAP);
      wait(me, M, 200);
      for (let k = 0; k < 30; k += 1) { me.step(); me.draw(); }
      return { me, says: M.mapNow(me.g).says, px: me.px.slice() };
    };
    const [off, on] = [look(false), look(true)];
    assert.ok(off.says !== null && on.says !== null, 'no map');
    assert.deepEqual(on.says.names.map((n) => n.id), off.says.names.map((n) => n.id), 'the names are not the ones without the chart');
    const { me } = on, { w, h } = me, c = me.cam(), chart = me.L('cyclical/structure.ts').STRUCTURE_OF.get(me.g).chart, { LINE } = me.L(CHARTS);
    const changed = (x, y) => { const i = Math.floor(y) * w + Math.floor(x); return x >= 0 && y >= 0 && x < w && y < h && on.px[i] !== off.px[i]; };
    let ways = 0, drawn = 0;
    for (let i = 0; i < chart.count; i += 1) {
      if (chart.kind[i] !== LINE.lane) continue;
      const [ax, ay, ad] = cellOf(c, me.g.systems[chart.a[i]], w, h), [bx, by, bd] = cellOf(c, me.g.systems[chart.b[i]], w, h);
      const long = Math.hypot(bx - ax, by - ay);
      if (ad <= 0 || bd <= 0 || long < 9 || Math.min(ax, bx) < 1 || Math.max(ax, bx) > w - 2 || Math.min(ay, by) < 1 || Math.max(ay, by) > h - 2) continue;
      ways += 1;
      for (let d = 2; d < long - 2; d += 1) if (changed(ax + ((bx - ax) * d) / long, ay + ((by - ay) * d) / long)) { drawn += 1; break; }
    }
    assert.ok(ways > 20 && drawn > ways * 0.8, `${drawn} of ${ways} lanes in the picture are drawn`);
    const plain = open({ nth: 3, plants }), C = plain.L(CHARTS).CHART;
    assert.equal(C.on, false, 'the chart is on unasked');
    plain.act(plain.L(NAMES).CHART_ON);
    assert.equal(C.on, true, 'asked for in the address, the chart is not on');
    return `${drawn} of ${ways} lanes drawn under the same ${on.says.names.length} words; off as it comes, on by the address`;
  },
};
const JOBS = [['1'], ['2'], ['3', '--part', '0'], ['3', '--part', '1'], ['3', '--part', '2'], ['4'], ['5', '--part', '0'], ['5', '--part', '1'], ['6'], ['7'], ['8']];
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done([code, out])); });
async function all(jobs, each) { const line = [...jobs]; await Promise.all(Array.from({ length: Math.max(1, Math.min(4, require('node:os').cpus().length)) }, async () => { while (line.length) await each(line.shift()); })); }
(async () => {
  if (argv.includes('--one')) { const k = opt('--one'); try { console.log(`ok ${k}: ${test[k]()}`); } catch (e) { console.log(`RED ${k}: ${e.message.split('\n')[0]}`); if (argv.includes('--stack')) console.log(e.stack); process.exit(1); } return; }
  let bad = 0;
  // (A plant is looked for in every part of its claim: one that finds it is enough.)
  if (argv.includes('--plants')) await all(!opt('--plants') || opt('--plants').startsWith('--') ? Object.keys(PLANTS) : opt('--plants').split(','), async (name) => { const claim = PLANTS[name][3]; let got = null; for (const job of JOBS.filter((j) => j[0] === claim).reverse()) { got = await child(['--one', ...job, '--plant', name]); if (got[0] !== 0) break; } const red = got[0] !== 0 && got[1].includes(`RED ${claim}`) && !/plant's line/.test(got[1]); if (!red) bad += 1; console.log(`${red ? 'caught' : 'NOT CAUGHT'} ${name}: ${got[1].trim().split('\n')[0].slice(0, 200)}`); });
  else await all(JOBS.filter((j) => !only || only.includes(j[0])), async (job) => { const [code, out] = await child(['--one', ...job, ...(opt('--base') ? ['--base', opt('--base')] : [])]); if (code !== 0) bad += 1; console.log(out.trim()); });
  if (bad > 0) { console.log(`${bad} not as they should be`); process.exit(1); } console.log('PASS');
})();
