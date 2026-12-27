/*
 * WORLDS LET GO (terrain/let-go.ts): the ground of worlds long left goes, and comes back the same. The site's own sky, no browser, no clock of the machine's.
 *   node Temp/check-terrain-let-go.cjs [--which git:<commit>]     the claims
 *   node Temp/check-terrain-let-go.cjs --plants                   each on a planted fault, which must turn it red
 * 1. LIMIT: after 24 worlds, and after the same 24 again, no more bytes are held than WORLDS_KEPT says, counted off the stores themselves (not by the rule's own sum).
 * 2. THERE: with room for none, the world followed is still there in every picture once it has come, in orbit, down by its ground and up.
 * 3. EDITED: a world set turning otherwise, left till its ground went, is come back to as it was left, cell for cell; and RESET still makes it the first one again.
 * 4. SAME: a world whose ground went is drawn, at the same moment from the same places, as at the first visit: 0 cells apart in orbit and near its ground.
 * 5. BOTH: to and fro between the two worlds there is, with the neighbours of both looked at for their colour, neither's ground ever goes.
 * 6. SOON: a world flown back to is made no later on the way than at the first visit, and its ground is whole no later after arriving.
 * 7. QUIET: at most one world a step goes, and none while a flight or a fall is on.
 * 8. COLOURS: with room for none, every world of a system still gets its colour from afar, and none is made over and over for it.
 * 9. ANOTHER: in another galaxy, the ground of the one left goes, whoever still holds its sky.
 * 10. BESIDE: two skies that move side by side leave each other's ground alone.
 * 11. GROUNDLESS: a world whose ground went, and that EDIT then made a gas giant, isn't waited for for good.
 */
'use strict';
const { spawn } = require('node:child_process');
const K = require('./worlds-let-go/kit.cjs');
const LET = 'let-go.ts', NONE = [LET, 'bytes: 40_000_000', 'bytes: 1'];
/** THE NEAR WAYS, whose colours from afar have every world of a system made (`own-ink.ts`): off on the page today, on for the two claims about it. */
const WAYS = ['near-ways.ts', 'on: false', 'on: true'], ways = (o) => ({ ...o, plants: [WAYS, ...o.plants] });
const PLANTS = {
  limit: ['nothing ever goes', [[LET, 'if (all <= WORLDS_KEPT.bytes', 'if (all <= 1e12 + WORLDS_KEPT.bytes']]],
  there: ['the world followed may go', [[LET, 'k !== key && k !== ts.learns', 'k !== ts.learns']]],
  edited: ['an edited world is not put aside', [[LET, 'if (ts.firstWorlds?.has(key) === true || ts.turning?.has(key) === true)', 'if (key === \'\')']]],
  same: ['a world come back to has its neighbour\'s rivers', [['globe.ts', '  const tiles = yield* tilesSteps(world);', '  const tiles = yield* tilesSteps(ts.gone === undefined ? world : { ...world, seed: world.seed + 1, sea: world.sea + 0.01 });']]],
  both: ['those made for their colour go last', [[LET, 'ts.followed?.has(k) !== true && may(k)) ?? [...(ts.followed ?? [])].find(may)', 'ts.followed?.has(k) === true && may(k)) ?? [...ts.worlds.keys()].find(may)']]],
  another: ['the galaxy left keeps its ground', [[LET, 'steps - at > STILL', 'steps - at > 1e9']]],
  soon: ['not asked for on the way', [[LET, 'madeAgain(ts, systems, to.system, to.planet, clock)', 'ts.worlds.has(key)']]],
  quiet: ['let go in the flight', [[LET, '(rests ? 1 : WORLDS_KEPT.waits)', '1']]],
  beside: ['a sky is left as soon as another moves', [[LET, 'const STILL = 120;', 'const STILL = 0;']]],
  colours: ['the one whose colour is learnt may go', [[LET, ' && k !== ts.learns', '']]],
};
PLANTS.groundless = ['a world without ground is waited for', [[LET, 'if (w === null) return ts.worlds.has(`${system}:${planet}:-1`);', 'if (w === null) return false;']]];
const keyOf = ([k, q]) => `${k}:${q}:-1`;
const total = (h) => h.tiles + h.rivers + h.clouds + h.inks + h.waiting;

const RUNS = {
  async limit(o) {
    const p = await K.open(o), list = K.worldsOf(p, 24), most = p.L('starfieldplus/terrain/index.ts').WORLDS_KEPT?.bytes ?? 40_000_000, at = [];
    let ball = Infinity;
    for (let r = 0; r < 2; r += 1) {
      for (const one of list) ball = Math.min(ball, K.visit(p, one, { look: 30, low: 0 }).r);
      p.play(30);
      at.push(total(K.held(p)));
    }
    return [list.length === 24 && ball > 20 && at.every((b) => b > 0 && b <= most), `24 worlds (the smallest ball ${ball.toFixed(0)} cells across its half): ${at.map(K.mb).join(' MB, the second round ')} MB held, of ${K.mb(most)} at the most`];
  },
  async there(o) {
    const p = await K.open(room(o)), list = K.worldsOf(p, 3);
    let [pictures, bare] = [0, 0];
    for (const one of [...list, ...list]) {
      let came = false;
      K.visit(p, one, { look: 40, each: () => {
        const ts = p.g.terrain, w = ts.worlds.get(keyOf(one)), there = w != null;
        came ||= there && ts.seen.has(w.key);
        if (came) { pictures += 1; if (!there || !ts.seen.has(w.key)) bare += 1; }
      } });
    }
    const left = [...p.g.terrain.worlds.values()].filter((w) => w !== null).length;
    return [pictures > 400 && bare === 0 && left <= 2, `${pictures} pictures of a world followed, ${bare} without its ground; ${left} kept with room for none`];
  },
  async edited(o) {
    // (A desert, whose rivers and clouds tell near its ground what it was made from.)
    const p = await K.open(room(o)), all = K.worldsOf(p, 400, true), T = p.L('starfieldplus/turns.ts'), { worldKindOf } = p.L('starfieldplus/true-colour.ts');
    const a = all.find((one) => worldKindOf(p.g.terrain, p.g.systems, ...one) === 'desert'), others = all.filter(([k]) => k !== a[0]).slice(0, 2);
    K.visit(p, a, { low: 0 });
    const views = [K.viewNow(p)];
    K.visit(p, a, { look: 5 });
    views.push(K.viewNow(p));
    const stills = () => views.map((v) => K.still(p, a, v)), apart = (x, y) => x.map((c, i) => K.apart(c, y[i]));
    const plain = stills(), body = T.turnBody(p.g.systems, ...a), spin = body.spin * 2.5;
    T.setTurning(p.g.systems, ...a, spin, body.axis + 0.7);
    p.play(200);
    const left = stills();
    for (const one of others) K.visit(p, one, { look: 30, low: 0 });
    const went = !p.g.terrain.worlds.has(keyOf(a));
    K.visit(p, a, { low: 0 });
    const back = stills(), turns = p.g.terrain.worlds.get(keyOf(a)).spin === spin;
    T.resetTurning(p.g.systems, a[0]);
    p.play(200);
    const changed = apart(plain, left), off = apart(left, back), again = apart(plain, stills());
    return [went && changed.every((n) => n > 1000) && turns && [...off, ...again].every((n) => n === 0), `the edit changed ${changed.join('/')} cells (orbit/near its ground); its ground ${went ? 'went' : 'NEVER WENT'}; come back to ${off.join('/')} apart, ${turns ? 'still turning as set' : 'THE EDIT LOST'}; after RESET ${again.join('/')} apart from the first`];
  },
  async same(o) {
    const p = await K.open(room(o)), list = K.worldsOf(p, 6), was = [];
    let went = 0;
    for (const one of list) {
      K.visit(p, one, { low: 0 });
      const views = [K.viewNow(p)];
      K.visit(p, one, { look: 5 });
      views.push(K.viewNow(p));
      was.push([views, views.map((v) => K.still(p, one, v))]);
    }
    const off = [];
    for (const [n, one] of list.entries()) {
      if (!p.g.terrain.worlds.has(keyOf(one))) went += 1;
      K.visit(p, one, { low: 0 });
      off.push(was[n][0].map((v, i) => K.apart(was[n][1][i], K.still(p, one, v))));
    }
    const near = was.filter(([v]) => v[1].camera !== undefined).length;
    return [went >= 5 && near === 6 && off.flat().every((n) => n === 0), `6 worlds, the ground of ${went} gone between: ${off.map((x) => x.join('/')).join(' ')} cells apart (orbit/near its ground)`];
  },
  async both(o) {
    const p = await K.open(ways(o)), systems = new Map();
    for (const one of K.worldsOf(p, 400, true)) systems.set(one[0], [...(systems.get(one[0]) ?? []), one]);
    const [x, y] = [...systems.values()].sort((a, b) => b.length - a.length);
    let missed = 0;
    // (Till their neighbours' colours are learnt.)
    K.visit(p, x[0], { look: 60 });
    K.visit(p, [y[0][0], -1], { look: 260, low: 0 });
    K.visit(p, y[0], { look: 60 });
    const made = p.g.terrain.worlds.size, gone = p.g.terrain.gone?.size ?? 0;
    for (const one of [x[0], y[0], x[0], y[0]]) { if (!p.g.terrain.worlds.has(keyOf(one))) missed += 1; K.visit(p, one, { look: 60 }); }
    return [missed === 0 && x.length + y.length > 6 && gone > 0, `two systems of ${x.length} and ${y.length} worlds, ${made} made and ${gone} gone: of 4 flights back ${missed} found theirs gone`];
  },
  async soon(o) {
    const p = await K.open(room(o)), list = K.worldsOf(p, 5), first = [], back = [];
    for (const into of [first, back]) for (const one of list) {
      let [n, made, arrived, whole] = [0, -1, -1, -1];
      K.visit(p, one, { low: 0, each: (part) => {
        n += 1;
        if (made < 0 && p.g.terrain.worlds.get(keyOf(one))) made = n;
        if (arrived < 0 && part === 'orbit') arrived = n;
        if (whole < 0 && part === 'orbit' && made > 0 && p.drawn.key === p.g.terrain.worlds.get(keyOf(one)).key && p.drawn.wanted === 0) whole = n;
      } });
      // (Of a flight's length each its own: how long before arriving it is there, and how long after its ground is whole.)
      into.push({ made: made - arrived, whole: whole - arrived });
    }
    const say = (l) => l.map((x) => `${x.made}/${x.whole}`).join(' ');
    // (Asked for as one sets off: at least twice as long before arriving as the first time. Since ONE LIGHT the ground comes in so quickly that the second half alone no longer saw the plant.)
    return [back.every((x, i) => x.made <= Math.min(-1, 2 * first[i].made) && x.whole <= first[i].whole + 2), `steps from arriving to the world made / its ground whole: first ${say(first)}; come back to ${say(back)}`];
  },
  async quiet(o) {
    // (Room for one and a little: something has to go on every way.)
    const p = await K.open({ ...o, plants: [[LET, 'bytes: 40_000_000', 'bytes: 16_000_000'], ...o.plants] });
    let [before, most, moving, all] = [0, 0, 0, 0];
    const each = (part) => { const n = p.g.terrain.gone?.size ?? 0, went = n - before; before = n; if (went <= 0) return; all += went; most = Math.max(most, went); if (part !== 'orbit') moving += went; };
    for (const one of K.worldsOf(p, 6)) K.visit(p, one, { look: 60, each });
    return [all >= 4 && most === 1 && moving === 0, `${all} worlds went, at most ${most} a step, ${moving} of them while one flew or fell`];
  },
  async another(o) {
    // (A moment of a cycle in which both have worlds in the light.)
    const p = await K.open({ ...o, at: Date.UTC(2026, 11, 26, 1, 18), from: 0.4 }), first = K.worldsOf(p, 3);
    for (const one of first) K.visit(p, one, { look: 20, low: 0 });
    const old = p.g.terrain, was = old.seen.size;
    for (let i = 0; i < 4000 && p.state.rung !== 'cosmos'; i += 1) { if (i % 12 === 0) p.act('wheel-out'); p.step(); if (i % 3 === 0) p.draw(); }
    for (let i = 0; i < 12; i += 1) { p.act('wheel-out'); p.play(8); }
    p.enter(0.5);
    const [one] = K.worldsOf(p, 1);
    K.visit(p, one, { look: 40, low: 0 });
    return [p.g.terrain !== old && was === 3 && old.seen.size === 0 && old.worlds.size === 0 && p.g.terrain.seen.size === 1, `${was} worlds with ground in the galaxy left, ${old.seen.size} once in another, where ${p.g.terrain.seen.size} has`];
  },
  async beside(o) {
    const p = await K.open(o), [one] = K.worldsOf(p, 1), { keepWorlds, makeTerrainState } = p.L('starfieldplus/terrain/index.ts');
    K.visit(p, one, { look: 20, low: 0 });
    const ts = p.g.terrain, other = makeTerrainState();
    let bare = 0;
    for (let i = 0; i < 400; i += 1) { keepWorlds(other, p.g.systems, null, true, 0); p.step(); if (i % 4 === 0) p.draw(); if (!ts.worlds.has(keyOf(one)) || ts.seen.size === 0) bare += 1; }
    return [ts.seen.size === 1 && bare === 0, `400 steps of two skies by turns: ${bare} with the world of the one gone`];
  },
  async groundless(o) {
    const p = await K.open(room(o)), list = K.worldsOf(p, 3), [a] = list, key = keyOf(a), ts = p.g.terrain;
    for (const one of list) K.visit(p, one, { look: 30, low: 0 });
    const went = ts.gone?.has(key) === true && !ts.worlds.has(key);
    const body = ts.bodies[a[0]].bodies.find((b) => b.planet === a[1] && b.moon === -1);
    body.kind = 'gas';
    K.visit(p, a, { look: 60, low: 0 });
    return [went && ts.worlds.get(key) === null && !ts.gone.has(key), `its ground ${went ? 'went' : 'NEVER WENT'}; as a gas giant it ${ts.worlds.get(key) === null ? 'has none' : 'HAS GROUND'} and is ${ts.gone?.has(key) ? 'STILL WAITED FOR' : 'waited for no more'}`];
  },
  async colours(o) {
    const p = await K.open(room(ways(o))), systems = new Map(), ts = p.g.terrain, makes = new Map();
    for (const one of K.worldsOf(p, 400, true)) systems.set(one[0], [...(systems.get(one[0]) ?? []), one]);
    const [x] = [...systems.values()].sort((a, b) => b.length - a.length), had = new Set();
    K.visit(p, [x[0][0], -1], { look: 420, low: 0, each: () => { for (const one of x) { const key = keyOf(one), there = !!ts.worlds.get(key); if (there && !had.has(key)) makes.set(key, (makes.get(key) ?? 0) + 1); if (there) had.add(key); else had.delete(key); } } });
    const { ownPart } = p.L('starfieldplus/own-ink.ts'), learnt = x.filter(([k, q]) => ownPart(p.g, k, q) >= 1).length, most = Math.max(...makes.values());
    return [x.length >= 4 && learnt === x.length && most === 1, `a system of ${x.length} worlds: ${learnt} have their colour, none made more than ${most} time${most === 1 ? '' : 's'}`];
  },
};
/** Room for none. (Before there was a rule there is no such line.) */
const room = (o) => (/^git/.test(o.which) ? o : { ...o, plants: [NONE, ...o.plants] });

if (process.argv[2] === '--one') {
  const [, , , claim, which, plant] = process.argv;
  RUNS[claim]({ which, plants: plant === undefined ? [] : PLANTS[plant][1] }).then((r) => process.stdout.write(JSON.stringify(r), () => process.exit(0)), (e) => { console.error(e); process.exit(1); });
} else {
  const planted = process.argv.includes('--plants'), at = process.argv.indexOf('--which'), which = at < 0 ? 'new' : process.argv[at + 1], only = process.argv.indexOf('--only');
  const jobs = only < 0 ? Object.keys(RUNS) : process.argv[only + 1].split(',');
  let bad = 0;
  const one = (claim) => new Promise((done) => {
    const c = spawn(process.execPath, [__filename, '--one', claim, which, ...(planted ? [claim] : [])], { stdio: ['ignore', 'pipe', 'pipe'] });
    let [o, e] = ['', ''];
    c.stdout.on('data', (d) => (o += d));
    c.stderr.on('data', (d) => (e += d));
    c.on('exit', (code) => done(code === 0 ? JSON.parse(o) : [null, e]));
  });
  const lane = async () => {
    for (let claim = jobs.shift(); claim !== undefined; claim = jobs.shift()) {
      const [ok, says] = await one(claim);
      // (One that broke off has shown nothing, planted or not.)
      if (ok === null || ok === planted) bad += 1;
      console.log(`${ok === null ? 'BROKE' : ok ? 'green' : 'RED  '} ${claim}: ${says}${planted ? `   <- planted: ${PLANTS[claim][0]}` : ''}`);
    }
  };
  Promise.all([lane(), lane(), lane(), lane()]).then(() => {
    console.log(bad === 0 ? (planted ? 'EVERY PLANT WAS CAUGHT' : 'ALL GREEN') : `${bad} ${planted ? 'PLANTS WERE NOT CAUGHT' : 'CLAIMS RED'}`);
    process.exit(bad === 0 ? 0 : 1);
  });
}
