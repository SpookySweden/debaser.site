/* eslint-disable */
/**
 * THE NEW LAND ON EVERY LIVING WORLD (docs/lanes/land-for-all/BRIEF.md, step 2), claim by claim, each with faults planted for it (--plants: every one must be seen red). No browser and no card: the switch and the watch are loaded as they are,
 * and everything heavy behind them (the card, the hand, the world) is a stand-in here, with a clock of its own. It reads app/lib/backdrops/land-living.ts and land-living-watch.ts.
 *   ADDRESS  what the address asks for: ?land=1, ?land=grown-soft, the others, and none with the switch off and on (how the switch is committed is said, not judged); and who asks by the address gets OMEGA worn, the switch alone wears nothing
 *   GOES     who flies to a world gets one hand for it, told to grow once, and no second while one stands there
 *   SYSTEM   in a system its living worlds one after another, never two hands, the dead never
 *   CHANGES  flown from one world to another: the first is dropped, the second stands
 *   LATE     flown on while the code is still on its way: no hand for the world already left
 *   DEAD     a world without rain, or without water, gets no hand
 *   LEFT     after leaving the hand stays for GROWS.left, then is dropped; who comes back sooner finds the same
 *   CANT     a phone, too little memory, no OffscreenCanvas, no card, a small card: never a hand; no card is asked for once (soft: a small card will do)
 *   TAKEN    somebody else's hand is left alone
 *   END      after end() nothing is left and nothing more is made
 *   node Temp/check-land-living.cjs [--plants]
 */
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops');

/** A file of the site as it is (with the planted faults), run with a `require` of our own and our own `navigator`, `OffscreenCanvas` and `performance`. */
function load(name, plants, need, env) {
  let text = fs.readFileSync(path.join(DIR, `${name}.ts`), 'utf8').replace(/\r\n/g, '\n');
  for (const [file, from, to] of plants) if (file === name) { if (text.split(from).length !== 2) throw Object.assign(new Error(`not once in ${file}.ts: ${from}`), { unplanted: true }); text = text.replace(from, () => to); }
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText;
  if (/\bimport\(/.test(js)) throw new Error(`${name}.ts: an import() got past the stand-ins`);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', 'navigator', 'OffscreenCanvas', 'performance', js)(module, module.exports, need, env.navigator, env.canvas, { now: () => env.t });
  return module.exports;
}
const DESK = () => ({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140 Safari/537.36', deviceMemory: 8, userAgentData: { mobile: false } });
/** A fresh watch on a machine of its own. */
function rig(plants, { navigator = DESK(), canvas = true, card = true, big = true, key = 'card' } = {}) {
  const env = { navigator, canvas: canvas ? function () {} : undefined, t: 1000, hands: [], twoAtOnce: 0, asked: 0, dressed: new Set(), LAND: { hand: null } };
  const CARE = { soft: false, card: card ? { big } : null, here: () => { env.asked += 1; return card; } };
  const makeAllHand = (goal, more, refuse) => {
    if (env.hands.some((h) => !h.drops)) env.twoAtOnce += 1;
    const hand = { goal, more, refuse, grew: 0, drops: 0, holds: false, wants: true, grows() { this.grew += 1; this.holds = true; }, drop() { this.drops += 1; this.holds = false; } };
    env.hands.push(hand); return hand;
  };
  const stand = {
    './land-for-all': { LAND_WATCH: { now: null, key: null } }, './last-hand': { CARE }, './fly-the-land': { LAND: env.LAND },
    './land-for-all-on': { makeAllHand, dressed: (g) => env.dressed.has(`${g.galaxy}/${g.system}/${g.planet}`) },
    './land-for-all-memory': { MEMORY: { least: 8 }, holds: (gl) => gl.big },
    './starfieldplus/layers': { bodiesOf: (systems) => systems },
    './starfieldplus/terrain/planet': { worldBasics: (body) => ({ kind: body.kind, water: body.water }) },
  };
  const need = (s) => { if (s === './land-living') return living; if (!(s in stand)) throw new Error(`no stand-in for ${s}`); return stand[s]; };
  const living = load('land-living', plants, need, env), mod = load('land-living-watch', plants, need, env), watch = mod.makeLivingWatch(key);
  const flush = async () => { for (let k = 0; k < 3; k += 1) await new Promise(setImmediate); };
  const go = async (state, many = 1, ms = 16) => { for (let k = 0; k < many; k += 1) { env.t += ms; watch.step(state); await flush(); } };
  return { env, watch, flush, go, CARE, GROWS: living.GROWS, LIVES: mod.LIVES };
}
/** A system of planets, each `[kind, water]`, and one who is at `planet` of it (-1: in the system). */
const system = (list) => ({ planets: list.map(() => ({})), suns: [{ heat: 1 }], bodies: list.map(([kind, water], planet) => ({ planet, moon: -1, kind, water })) });
const LIVING3 = [['temperate', 0.6], ['airless', 0], ['ocean', 0.9], ['gas', 0], ['desert', 0.1]];
const at = (planet, list = LIVING3) => ({ rung: 'galaxy', seed: 7, galaxy: { systems: [system(list)], visit: { system: 0, planet } } });
const AWAY = { rung: 'galaxy', seed: 7, galaxy: { systems: [system(LIVING3)], visit: null } };
const who = (h) => (h === null ? 'nothing' : h.goal ? `planet ${h.goal.planet}'s` : "somebody else's");
const must = (ok, words) => { if (!ok) throw new Error(words); };

const CLAIMS = {
  async ADDRESS(plants) {
    const m = load('land-living', plants, () => { throw new Error('it loads something'); }, { t: 0 }), committed = m.LIVING.on, wrong = []; let n = 0;
    for (const on of [false, true]) { m.LIVING.on = on; for (const [search, want] of [['?land=1', 'card'], ['?land=grown-soft', 'soft'], ['?land=0', null], ['?land=show', null], ['?land=grown', null], ['', on ? 'card' : null], ['?x=1', on ? 'card' : null]]) { n += 1; const got = m.livingAsked(search); if (got !== want) wrong.push(`'${search}' with the switch ${on ? 'on' : 'off'} gives ${got}, not ${want}`); } }
    for (const on of [false, true]) { m.LIVING.on = on; for (const [search, want] of [['?land=1', true], ['?land=show', true], ['?land=soft', true], ['?land=grown-soft', true], ['?land=0', false], ['', false], ['?x=1', false]]) { n += 1; if (m.landInAddress(search) !== want) wrong.push(`'${search}' with the switch ${on ? 'on' : 'off'}: OMEGA is ${want ? 'not ' : ''}worn for it`); } }
    must(wrong.length === 0, wrong.join('; '));
    return `${n} addresses answered as they should; LIVING.on as committed: ${committed}`;
  },
  async GOES(plants) {
    const r = rig(plants); await r.go(at(0)); const h = r.env.hands[0];
    must(r.env.hands.length === 1, `${r.env.hands.length} hands after the first step`);
    const g = h.goal, grew = h.grew;
    must(g.galaxy === 7 && g.system === 0 && g.planet === 0 && g.hour === null && h.more === null, `made for ${JSON.stringify(g)}`);
    must(grew === 1 && r.env.LAND.hand === h, `grows() ${grew} times as the code came, LAND.hand is ${who(r.env.LAND.hand)}`);
    await r.go(at(0), 300);
    must(r.env.hands.length === 1 && h.grew === 1 && h.drops === 0 && r.env.LAND.hand === h, `after 300 more steps: ${r.env.hands.length} hands, grows() ${h.grew}, dropped ${h.drops}`);
    return 'one hand for galaxy 7, system 0, planet 0, hour null; grows() 1; 300 steps more, no second';
  },
  async SYSTEM(plants) {
    const r = rig(plants), seen = [];
    for (let k = 0; k < 6; k += 1) {
      await r.go(at(-1), 2); const h = r.env.LAND.hand; if (h === null || seen.includes(h.goal.planet)) break;
      seen.push(h.goal.planet); const many = r.env.hands.length; await r.go(at(-1), 20);
      must(r.env.hands.length === many, `the next one (planet ${r.env.LAND.hand.goal.planet}) was begun before planet ${h.goal.planet} was dressed`);
      r.env.dressed.add(`7/0/${h.goal.planet}`);
    }
    await r.go(at(-1), 100);
    const made = r.env.hands.map((h) => h.goal.planet);
    must(made.join() === '0,2,4', `hands made for planets ${made.join(', ') || 'none'}, not 0, 2, 4`);
    must(r.env.twoAtOnce === 0, `${r.env.twoAtOnce} times two hands at once`);
    must(r.env.hands[0].drops === 1 && r.env.hands[1].drops === 1 && r.env.hands[2].drops === 0 && r.env.LAND.hand === r.env.hands[2], `dropped ${r.env.hands.map((h) => h.drops).join('/')}, LAND.hand is ${who(r.env.LAND.hand)}`);
    return 'planets 0, 2, 4 of five one after another, each once the one before was dressed, never two; the two dead never; then nothing more';
  },
  async CHANGES(plants) {
    const r = rig(plants); await r.go(at(0), 5); await r.go(at(2), 5); const [a, b] = r.env.hands;
    must(r.env.hands.length === 2 && a.drops === 1 && b.goal.planet === 2 && b.drops === 0 && r.env.LAND.hand === b && r.env.twoAtOnce === 0, `${r.env.hands.length} hands, the first dropped ${a.drops} times, LAND.hand is ${who(r.env.LAND.hand)}`);
    return 'planet 0 then planet 2: the first dropped before the second was made, LAND.hand is the second';
  },
  async LATE(plants) {
    const r = rig(plants);
    r.watch.step(at(0)); r.env.t += 16; r.watch.step(at(2)); r.env.t += 16; r.watch.step(at(2)); await r.flush();
    const old = r.env.hands.find((h) => h.goal.planet === 0), held = who(r.env.LAND.hand), grew = old?.grew;
    await r.go(at(2), 5); const end = who(r.env.LAND.hand), right = r.env.LAND.hand?.goal.planet === 2;
    must(!old && right, `${old ? `gone on to planet 2 before the code came, yet a hand is made for planet 0, takes LAND.hand (${held}) and gets grows() ${grew} time(s)` : 'no hand for planet 0'}; 5 steps later LAND.hand is ${end}${old ? `, the first dropped ${old.drops} time(s)` : ''}`);
    return "gone on before the code came: no hand for the world left, LAND.hand is planet 2's";
  },
  async DEAD(plants) {
    const dead = [...['ice', 'volcanic', 'metal', 'airless', 'gas', 'anomaly', 'eye', 'drowned', 'salt', 'shattered'].map((k) => [k, 1]), ['desert', 0], ['temperate', 0], ['ocean', 0]], wrong = [];
    for (const one of dead) for (const planet of [0, -1]) { const r = rig(plants); await r.go(at(planet, [one]), 10); if (r.env.hands.length) wrong.push(`${one[0]} with water ${one[1]}${planet < 0 ? ' (from its system)' : ''}`); }
    must(wrong.length === 0, `a hand for ${wrong.join(', ')}`);
    return `${dead.length} dead worlds, flown to and from their system: no hand`;
  },
  async LEFT(plants) {
    const r = rig(plants); await r.go(at(0), 5); const h = r.env.LAND.hand, left = r.GROWS.left;
    await r.go(AWAY, 1, left - 1000); must(h.drops === 0 && r.env.LAND.hand === h, `dropped ${left - 1000} ms after leaving`);
    await r.go(at(0), 5); must(r.env.hands.length === 1 && r.env.LAND.hand === h && h.drops === 0, `who comes back finds ${r.env.hands.length} hands made, the first dropped ${h.drops} times`);
    await r.go(AWAY, 1, left - 1); must(h.drops === 0, `dropped ${left - 1} ms after leaving`);
    await r.go(AWAY, 1, 2); must(h.drops === 1 && r.env.LAND.hand === null, `${left + 1} ms after leaving: dropped ${h.drops} times, LAND.hand is ${who(r.env.LAND.hand)}`);
    await r.go(AWAY, 20); must(r.env.hands.length === 1, 'another hand made while away');
    return `kept at ${left - 1} ms away, the same one for who comes back; dropped at ${left + 1} ms`;
  },
  async CANT(plants) {
    const cases = [
      ['a phone by its client hints', { navigator: { ...DESK(), userAgentData: { mobile: true } } }],
      ['an Android by its name', { navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140', deviceMemory: 8 } }],
      ['4 GB of memory', { navigator: { ...DESK(), deviceMemory: 4 } }],
      ['no OffscreenCanvas', { canvas: false }],
      ['no card', { card: false }],
      ['a small card', { big: false }],
    ], wrong = [];
    for (const [name, how] of cases) { const r = rig(plants, how); for (let k = 0; k < 10; k += 1) await r.go(at(k % 2 ? 2 : 0), 5); if (r.env.hands.length || r.env.LAND.hand !== null) wrong.push(`${name}: ${r.env.hands.length} hands`); if (r.env.asked > 1) wrong.push(`${name}: the card asked for ${r.env.asked} times`); }
    for (const [name, how, soft] of [['a desktop', {}, false], ['soft with a small card', { big: false, key: 'soft' }, true], ['a browser that tells no memory', { navigator: { userAgent: DESK().userAgent } }, false]]) { const r = rig(plants, how); await r.go(at(0), 5); if (r.env.hands.length !== 1 || r.CARE.soft !== soft) wrong.push(`${name}: ${r.env.hands.length} hands, CARE.soft ${r.CARE.soft}`); }
    must(wrong.length === 0, wrong.join('; '));
    return `${cases.length} machines that can't, 50 steps over two worlds each: no hand, the card asked once at most; a desktop, soft with a small card, and no word of memory: one hand`;
  },
  async TAKEN(plants) {
    const other = { drops: 0, drop() { this.drops += 1; } }, r = rig(plants); r.env.LAND.hand = other;
    await r.go(at(0), 20); await r.go(at(2), 20); const made = r.env.hands.length; r.watch.end();
    must(r.env.LAND.hand === other && other.drops === 0 && made === 0, `${made} hands made, LAND.hand is ${who(r.env.LAND.hand)}, theirs dropped ${other.drops} times`);
    const s = rig(plants); await s.go(at(0), 5); s.env.LAND.hand = other; await s.go(at(2), 5); s.watch.end();
    must(s.env.LAND.hand === other && other.drops === 0 && s.env.hands[0].drops === 1, `taken after ours was made: LAND.hand is ${who(s.env.LAND.hand)}, theirs dropped ${other.drops}, ours ${s.env.hands[0].drops}`);
    const u = rig(plants); u.watch.step(at(0)); u.env.LAND.hand = other; await u.flush(); await u.go(at(0), 5); const before = u.env.hands.length; u.env.LAND.hand = null; await u.go(at(0), 5);
    must(before === 0 && u.env.hands.length === 1 && u.env.LAND.hand === u.env.hands[0], `theirs came while our code was on its way: ${before} hands of ours meanwhile, ${u.env.hands.length} once they had let go`);
    return 'theirs stays, before ours is made and after, over two worlds and end(); never dropped; and once they let go the world one stands at gets its own';
  },
  async END(plants) {
    const r = rig(plants); await r.go(at(0), 5); const h = r.env.LAND.hand; r.watch.end();
    must(h.drops === 1 && r.env.LAND.hand === null, `at end(): dropped ${h.drops} times, LAND.hand is ${who(r.env.LAND.hand)}`);
    await r.go(at(0), 5); await r.go(at(2), 50); await r.go(at(-1), 50);
    must(r.env.hands.length === 1 && r.env.LAND.hand === null, `${r.env.hands.length - 1} more hands after end()`);
    const s = rig(plants); s.watch.step(at(0)); s.watch.end(); await s.flush(); await s.go(at(0), 20);
    must(s.env.hands.length === 0 && s.env.LAND.hand === null, `end() while the code was on its way: ${s.env.hands.length} hands, LAND.hand is ${who(s.env.LAND.hand)}`);
    return 'dropped and LAND.hand null; 105 steps more, none; end() while the code was on its way: none';
  },
};

const L = 'land-living', W = 'land-living-watch';
const PLANTS = [
  ['ADDRESS', 'one asks for the soft card', [[L, "said === '1' ? 'card'", "said === '1' ? 'soft'"]]],
  ['ADDRESS', 'the switch heeded over the address', [[L, 'said === null && LIVING.on', 'LIVING.on']]],
  ['ADDRESS', 'OMEGA not worn for who asks for the land', [['land-living', "['1', 'grown-soft', 'show', 'soft'].includes", "['show', 'soft'].includes"]]],
  ['GOES', 'never told to grow as its code comes', [[W, 'LIVES.made += 1; hand.grows();', 'LIVES.made += 1;']]],
  ['SYSTEM', 'a dressed ball not heeded', [[W, '!isDressed({ galaxy: state.seed, system: f.system, planet: f.planet, hour: null })', 'true']]],
  ['CHANGES', 'the first world not let go', [[W, 'letGo(); const its: Goal', 'const its: Goal']]],
  ['LATE', 'nobody asks where one is when the code comes', [[W, ' || now_.system !== system || now_.planet !== planet', '']]],
  ['DEAD', 'water not asked for', [[W, ' && water > 0', '']]],
  ['LEFT', 'let go as soon as one leaves', [[W, 'now - last > GROWS.left', 'now - last > 0']]],
  ['CANT', 'client hints not heard', [[W, 'n.userAgentData?.mobile === true ||', '']]],
  ['CANT', 'memory not asked', [[W, 'n.deviceMemory < MEMORY.least', 'false']]],
  ['CANT', 'OffscreenCanvas not looked for', [[W, " || typeof OffscreenCanvas === 'undefined'", '']]],
  ['CANT', 'a missing card asked for again', [[W, "refuse('no card', true)", "refuse('no card')"]]],
  ['CANT', 'a small card taken', [[W, '!holds(care.card)', 'false']]],
  ['TAKEN', "somebody else's hand written over", [[W, 'if (LAND.hand !== null || now_ === null', 'if (now_ === null'], [W, 'if (sent || (hand === null && LAND.hand !== null)) return;', 'if (sent) return;']]],
  ['TAKEN', 'a world forgotten for good because somebody was there', [[W, 'goal = null; LIVES.goal = null; return; }', 'return; }']]],
  ['END', 'end() that only lets go', [[W, 'end() { letGo(); none = true; ', 'end() { letGo(); ']]],
  ['END', 'what comes late not thrown away', [[W, 'if (goal !== its) return;', '']]],
  ['END', 'LAND.hand not given back', [[W, 'if (LAND.hand === hand) LAND.hand = null; ', '']]],
];

const run = async (name, plants) => { try { return { ok: true, t: await CLAIMS[name](plants) }; } catch (e) { return { ok: false, t: String(e.message ?? e).split('\n')[0], unplanted: e.unplanted === true, crashed: !(e.constructor === Error) }; } };
(async () => {
  let bad = 0;
  if (!process.argv.includes('--plants')) {
    for (const name of Object.keys(CLAIMS)) { const r = await run(name, []); if (!r.ok) bad += 1; console.log(`${r.ok ? 'ok  ' : 'RED '} ${name.padEnd(8)} ${r.t}`); }
  } else {
    const bare = {}; for (const name of Object.keys(CLAIMS)) bare[name] = await run(name, []);
    for (const [name, what, plants] of PLANTS) {
      const r = await run(name, plants);
      if (r.unplanted) { console.log(`NOT PLANTED ${name}  ${what}: ${r.t}`); process.exit(1); }
      // (A claim that is red by itself counts a plant only where the plant changes what it says.)
      const seen = !r.ok && !r.crashed && r.t !== bare[name].t; if (!seen) bad += 1;
      console.log(`${seen ? 'caught  ' : 'NOT SEEN'} ${name.padEnd(8)} ${what}${bare[name].ok ? '' : ' (red unplanted too)'}: ${r.t}`);
    }
  }
  console.log(bad === 0 ? (process.argv.includes('--plants') ? 'every plant seen' : 'all hold') : `${bad} ${process.argv.includes('--plants') ? 'not seen' : 'do not hold'}`);
  process.exit(bad === 0 ? 0 : 1);
})();
