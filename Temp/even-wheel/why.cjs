/* Why a check is red with the wheel on: the check's own code, the wheel on or off, more of it said. node Temp/even-wheel/why.cjs rolls|drift|near|glow|storm|door on|off [more] */
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), [, , what, how, more] = process.argv, on = how !== 'off', TEMP = path.join(ROOT, 'Temp');
const { loader } = require('../no-hitch/kit.cjs');
const run = (name, change, argv = []) => {
  const file = path.join(TEMP, name), m = new Module(file, null); let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const [from, to] of change) { const next = code.replace(from, to); if (next === code) throw new Error(`not there: ${from}`); code = next; }
  process.argv = [process.argv[0], file, ...argv]; m.filename = file; m.paths = Module._nodeModulePaths(TEMP); m._compile(code, file);
};
const compile = (name) => { for (const [, args] of fs.readFileSync(path.join(TEMP, name), 'utf8').matchAll(/^\s*\*\s*npx tsc (.*)$/gm)) execFileSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), '--strictNullChecks', ...args.trim().split(/\s+/)], { cwd: ROOT, stdio: 'inherit' }); };
const f = (x, n = 4) => (typeof x === 'number' ? Number(x.toPrecision(n)) : x);

if (what === 'rolls') {
  const L = loader(ROOT, [['cyclical/mark-live.ts', 'const LIVE = new WeakMap<object, Live>();', 'export const LIVE = new WeakMap<object, Live>();']]);
  L('even-wheel.ts').EVEN_WHEEL.on = on;
  const ring = []; let after = 0, dumps = 0;
  globalThis.__L = L;
  globalThis.__why = (state, galaxy, now, was, story, suns) => {
    const { go } = L('cyclical/mark-live.ts').LIVE.get(state) ?? {}, v = galaxy.visit; let [near, who, d] = [0, -1, 0];
    if (was !== null) suns.forEach((s, k) => { const [a, b] = [Math.hypot(was.x - s.x, was.y - s.y, was.z - s.z), Math.hypot(now.x - s.x, now.y - s.y, now.z - s.z)]; if (a / b > near) [near, who, d] = [a / b, k, b]; });
    const line = { near: f(near), sun: who, off: f(d), t: f(go?.t, 6), goal: f(go?.goal, 6), turn: f(go?.leg.turnRolls), rolls: f(go?.leg.rolls), far: go?.far, arrived: go?.arrived, at: v === null ? 'drift' : v === go?.home ? 'home' : v === go?.there ? 'there' : 'other', sys: v?.system, planet: v?.planet, zoom: f(v?.zoom, 6), shown: f(v?.shown, 6), arrive: f(v?.arrive), hShown: f(go?.home?.shown, 6), hZoom: f(go?.home?.zoom, 6), hSys: go?.home?.system, round: go?.round.length, view: go ? [f(go.view.x, 6), f(go.view.y, 6), f(go.view.z, 6)].join('/') : '' };
    ring.push(line); if (ring.length > 9) ring.shift();
    if (after > 0) { after -= 1; console.log('  +', JSON.stringify(line)); }
    else if (go && go.t > 0 && !go.arrived && near > 1.2015 && dumps < 3) { dumps += 1; after = 5; console.log(`LEAP after ${story.slice(-6).join(', ')}`); for (const l of ring) console.log('   ', JSON.stringify(l)); }
  };
  let n = 0, seen = false; const file = path.join(TEMP, 'check-omega-rolls.cjs');
  let last = ''; const lines = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n').map((l) => {
    if (l.startsWith('const ROADS = ')) return 'const ROADS = [];';
    if (l.startsWith('for (const seed of ROADS)')) { seen = true; return l; }
    if (l.startsWith('/* ----')) last = l;
    if (l.startsWith('if (frames < 5000')) return `for (const [w, p] of problems) console.log('RED', w, p.n, p.first); console.log('legs', told.legs); process.exit(0);\n${l}`;
    if (seen && (l === '{' || (l.startsWith('for (') && !l.includes('problems')))) { n += 1; return last.includes('---- 15') ? l : `if (false) ${l}`; }
    if (l.includes('const now = ST.galaxyCameraOf(galaxy);')) return `${l} __why(state, galaxy, now, was, story, suns());`;
    if (l.includes("others(0.35, ['spiral', 'giant', 'dwarf'], 9)") && more === '65') return 'walk(65, 3, FROM);';
    if (l.includes('for (const dice of [18, 10])') && more === '65') return '  for (const dice of [18, 10]) walk(65, 3, dice);';
    if (l.includes('for (const dice of [18, 10])') && more?.includes('-')) { const [a, b] = more.split('-').map(Number); return `  { const list = others(0.35, ['spiral', 'giant', 'dwarf'], 9).filter((_, n) => n % 3 === 0 || n > 6); for (let dice = ${a}; dice < ${b}; dice += 1) { const which = dice % list.length; walk(list[which], which, 100 + dice); walk(65, 3, 200 + dice); } }`; }
    return l;
  }).join('\n').replace(/require\(path\.join\(OUT, '([^']+)\.js'\)\)/g, "__L('$1.ts')");
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(TEMP); m._compile(lines, file);
}
if (what === 'drift') {
  const tell = (tag) => `(() => { const q = onScreen(sunOf(visit.system)), z = g.visit; console.log('${tag}', JSON.stringify({ frame: globalThis.__n = (globalThis.__n ?? 0) + 1, x: +q.x.toFixed(2), y: +q.y.toFixed(2), zoom: z.zoom, shown: z.shown, p: g.outer.p, yaw: +z.yaw.toFixed(4), off: z.off, held: z.held, behind: z.behind, aim: [g.aim.x, g.aim.y] })); })()`;
  run('check-omega-drift.cjs', [
    ['S.AUTO.on = false;', `S.AUTO.on = false; require(OUT + '/even-wheel.js').EVEN_WHEEL.on = ${on};`],
    ['  earlyFrames += 1;', `  earlyFrames += 1; if (earlyFrames < 5 || earlyFrames % 120 === 0) ${tell('early')};`],
    ['  frames += 1;\n', `  frames += 1; if (frames % 300 === 1) ${tell('late')};\n`],
    // (`nearer`: the check's own way out to its place left out, and put just where the glide had left it.)
    ...(more === 'nearer' ? [[/for \(let k = 0; k < 12 && g\.visit !== null && g\.visit\.zoom < 300;[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n\}\n/, 'g.visit.zoom = g.visit.shown = 201.43507529687167; raw(); s.drift.alone = 0;\n']] : more ? [['// Arrived, and M1 done easing the view on', `for (let j = 0; j < ${more}; j += 1) raw();\n// Arrived, and M1 done easing the view on`]] : []),
  ]);
}
if (what === 'near') {
  const { stand } = require('../near-ways/kit.cjs'), gap = Number(more ?? 16);
  const T = stand('middle', { w: 300, h: 162, first: (K) => { K.at('even-wheel').EVEN_WHEEL.on = on; } }), { g, who } = T; T.N.dust = false; T.K.at('even-wheel').EVEN_WHEEL.on = on;
  T.atSun(who.sun); let last = T.away(who.sun, who.planet).d; const said = [];
  const roll = (steps, draw) => { const z = g.visit.zoom, s = g.visit.shown; T.act('wheel-in'); const to = g.visit.zoom; T.go(steps, draw); const d = T.away(who.sun, who.planet).d; said.push(`${g.visit.planet < 0 ? 'sun' : 'world'} ${(last / d).toFixed(3)} (asked ${(z / to).toFixed(3)}, zoom ${to.toPrecision(4)}, shown ${s.toPrecision(4)} to ${g.visit.shown.toPrecision(4)})`); last = d; };
  for (let n = 0; n < 60 && g.visit.planet < 0; n += 1) { const p = T.spot(who.sun, who.planet), s = T.spot(who.sun, -1); T.point(p); if (p !== null && p.x > 2 && p.x < T.w - 2 && p.y > 2 && p.y < T.h - 2 && (s === null || Math.hypot(p.x - s.x, p.y - s.y) > 14 + g.sunR)) roll(gap, 8); else if (g.visit.zoom > 0.9) { T.point(null); roll(gap, 8); } else { T.go(gap, 8); last = T.away(who.sun, who.planet).d; } while (g.visit.arrive < 1) T.go(10, 5); }
  for (let n = 0; n < 60 && g.visit.zoom > (g.visit.first ?? 1) * 1.01; n += 1) roll(gap, 8);
  console.log(`near ${how}, ${gap} steps a roll:\n${said.join('\n')}`);
}
if (what === 'glow') {
  const [patch, minute] = more ? more.split('/').map(Number) : [5979, 38], { at, light } = require('../glow/kit.cjs');
  for (const away of [2.35, 1.9, 1.6]) {
    let E = null; const me = at(patch, minute, { up: 38, away, mist: { gas: 0.15, dust: 0.4, glow: 0.5 }, before: undefined, over: { minutes: 60 }, plants: [['even-wheel.ts', '{ on: true as boolean }', `{ on: ${on} as boolean }`]] }); E = me.L('even-wheel.ts').EVEN_WHEEL.on;
    const H = me.L('starfieldplus/hearth-live.ts'), cam = { ...me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(me.g) }, young = me.O.galaxyValues(me.state, me.v).youngShare, { w, h } = me.env, none = light(new Uint32Array(1), me.ground);
    const lights = [0.1, 0.5, 0.9].map((glow) => { H.forgetHearth(); const px = new Uint32Array(w * h), it = H.hearthNow(me.g, me.g.portrait, cam, px, w, h, { wave: 1, palette: me.palette, still: true, ground: me.ground, age: (me.g.age ?? 0) / 0.85, gas: 1, young, mist: { gas: 0.15, dust: 0.4, glow } }); it.draw(); return light(px, me.ground) - none; });
    const mean = (lights[0] + lights[1] + lights[2]) / 3, R = me.g.portrait.radius * (me.kind === 'dwarf' ? 1.5 : 1), v = me.g.visit;
    console.log(`glow, wheel ${E}: asked ${away}; stands ${(Math.hypot(cam.x, cam.y, cam.z) / R).toFixed(3)} radii off its middle, zoom ${v?.zoom.toPrecision(5)} shown ${v?.shown.toPrecision(5)}; light ${lights.map((l) => ((l / mean - 1) * 100).toFixed(1)).join(', ')} in 100 off`);
  }
}
if (what === 'storm') {
  compile('check-omega-inside-storm.cjs');
  if (more === 'mend') { const p = path.join(TEMP, 'omega-inside-storm-out/backdrops/starfieldplus/step-visit.js'), own = fs.readFileSync(p, 'utf8'), from = 'state.features.omega && visit.shown > visit.zoom * 1.0001'; if (!own.includes(from)) throw new Error('no such place'); fs.writeFileSync(p, own.replace(from, `state.features.omega && require('../even-wheel').glideEnds(visit) !== null && visit.shown > visit.zoom * 1.0001`)); }
  run('check-omega-inside-storm.cjs', [
    ["const E = require(path.join(OUT, 'engine.js'));", `const E = require(path.join(OUT, 'engine.js')); require(path.join(OUT, 'even-wheel.js')).EVEN_WHEEL.on = ${on};`],
    ["  engine.action(s, `storm:${storm.name}`, values, env);\n  run(s, ride);", "  engine.action(s, `storm:${storm.name}`, values, env);\n  { let had = null; run(s, ride, values, (k) => { const c = s.galaxy.visit?.terrain?.c ?? null; if ((c === null) !== (had === null) || k % 60 === 59) console.log('step', k, c === null ? `orbit zoom ${s.galaxy.visit.zoom.toPrecision(5)} shown ${s.galaxy.visit.shown.toPrecision(5)}` : `ground height ${Math.exp(c.lh).toPrecision(5)} aim ${Math.exp(c.lhAim).toPrecision(5)}`, 'over', s.galaxy.storms.ride?.over); had = c; }); }"],
    ["  const [near, middle] = [see(200, 400, H - 24, H), see(200, 400, line, line + 24)];", "  const [near, middle] = [see(200, 400, H - 24, H), see(200, 400, line, line + 24)]; console.log('near', near, 'middle', middle);"],
  ], [path.join(TEMP, 'omega-inside-storm-out'), 'law:0']);
}
if (what === 'door') {
  // Twenty rolls from the whole map, one every 40 ms, on a quick machine and on one so slow that the galaxy isn't made yet: how many of them the web has gone.
  const K = require('./kit.cjs');
  for (const slow of [false, true]) {
    const me = K.place(ROOT, 'web', { before: (L) => { L('even-wheel.ts').EVEN_WHEEL.on = on; } }), W = me.cosmos.root, z0 = W.cam.z; let t = 1e6; if (slow) performance.now = () => (t += 12);
    const ly = () => me.O.omegaEngine.meters(me.state, me.v, me.env).find((m) => m.id === 'view-ly')?.value ?? NaN, ly0 = ly(); const said = []; for (let k = 0; k < 420; k += 1) { if (k % 3 === 0 && k < 60) me.act('wheel-in'); me.picture(); if (k % 30 === 29) said.push(`${((k + 1) / 60).toFixed(1)} s ${me.state.rung} ${(Math.log(ly0 / ly()) / K.ONE).toFixed(3)}`); }
    console.log(`door, wheel ${how}, ${slow ? 'slow' : 'quick'}, from zoom ${z0} (the web's deepest ${me.S.ZOOM.most}, ${(Math.log(me.S.ZOOM.most / z0) / K.ONE).toFixed(3)} rolls on): ${said.join('; ')}`);
  }
}
if (what === 'mark') {
  // How far each key that flies turns the view in its first picture, from a star marked and gone to: as it is, without the clock's beginning, without the stop.
  compile('check-omega-mark-live.cjs');
  const p = path.join(TEMP, 'omega-mark-out/backdrops/even-wheel.js'); let law = fs.readFileSync(p, 'utf8');
  const out = (from, to) => { const next = law.replace(from, to); if (next === law) throw new Error(`not there: ${from}`); law = next; };
  if (more === 'noclock') out(/if \(CLOCK\.told === null\)\s*Object\.assign\(CLOCK, \{ now: 0, was: 0, ends: 0 \}\);/, '');
  // (`turn`: the key at every fifth of the turn to the star, whatever rolls that took.)
  if (more === 'nostop') out(/else if \(x === goal\) \{/, 'else if (false) {');
  fs.writeFileSync(p, law); Object.assign(process.env, { OMEGA_MARK_ONLY: 'taken', OMEGA_MARK_KIND: 'spiral,another spiral' });
  run('check-omega-mark-live.cjs', [
    ...(more === 'turn' ? [['for (const rolled of [0, 3, 8]) for (const how of [TO_HEART, \'follow\', \'next\', \'the web\']) {', 'for (const rolled of [0.2, 0.4, 0.6, 0.8, 0.95, 1.3]) for (const how of [TO_HEART, \'follow\', \'next\']) {'], ['for (let n = 0; n < rolled * 5; n += 1) { if (n % 5 === 0) go.act(\'wheel-in\'); go.step(); }', 'for (let n = 0; n < 200 && !(go.mark().t >= rolled); n += 1) { if (n % 5 === 0) go.act(\'wheel-in\'); go.step(); }']] : []),
    ["const O = q('cyclical/dive.js');", `const O = q('cyclical/dive.js'); q('even-wheel.js').EVEN_WHEEL.on = ${on};`],
    ["    } else {\n      const was = go.camera();\n      go.act(how);", "    } else {\n      const at = go.mark(), was = go.camera();\n      go.act(how);"],
    ["      if (turned(was, now) > TURN * 1.5)", "      console.log(hereName, how, 'after', rolled, 'at', at.t.toFixed(4), 'of', at.rolls, ':', ((turned(was, now) * 180) / Math.PI).toFixed(3), 'degrees');\n      if (turned(was, now) > TURN * 1.5)"],
  ]);
}
