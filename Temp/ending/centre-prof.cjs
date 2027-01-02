/*
 * THE ONE CENTRE: where a picture's time goes, function by function, switched on and off, as the engine's own sampler sees it.
 *   node Temp/ending/centre-prof.cjs [--at 38,42,49] [--view rest|whole] [--w 600 --h 323] [--pictures 200] [--n 4093]
 */
'use strict';
const { Session } = require('node:inspector');
const kit = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [w, h, n, pictures, view] = [Number(opt('w', 600)), Number(opt('h', 323)), Number(opt('n', 4093)), Number(opt('pictures', 200)), opt('view', 'rest')];
const session = new Session();
session.connect();
const ask = (what, given) => new Promise((done, fail) => session.post(what, given, (error, answer) => (error ? fail(error) : done(answer))));
(async () => {
  await ask('Profiler.enable');
  await ask('Profiler.setSamplingInterval', { interval: 250 });
  for (const m of opt('at', '38,42,49').split(',').map(Number)) for (const on of [false, true]) {
    const e = kit.engine(null, { watch: 'real' }), V = e.V.surveyEngine;
    e.lib('cyclical/ending-switch.ts').ONE_CENTRE.on = on;
    const ground = e.lib('theme.ts').themeGround('signal', true), env = { w, h, pointer: null, solids: [], random: kit.random(7), ground }, values = e.values({ minutes: 10 });
    e.clock.now = e.moment(n, m / 60, 10);
    const state = V.init(env, values), px = new Uint32Array(w * h);
    if (view === 'whole') V.action(state, 'survey', values, { ...env, still: true });
    const picture = () => { e.clock.now += 1000 / 60; V.step(state, values, env); px.fill(0); V.render(state, values, px, e.palette, env); };
    for (let k = 0; k < 90; k += 1) picture();
    await ask('Profiler.start');
    const from = performance.now();
    for (let k = 0; k < pictures; k += 1) picture();
    const each = (performance.now() - from) / pictures;
    const { profile } = await ask('Profiler.stop');
    const own = new Map(), named = new Map(profile.nodes.map((node) => [node.id, node.callFrame.functionName || '(nameless)']));
    profile.samples.forEach((id, k) => { const name = named.get(id); own.set(name, (own.get(name) ?? 0) + Math.max(0, profile.timeDeltas[k] ?? 0)); });
    const list = [...own].filter(([name]) => name !== '(idle)' && name !== '(program)').sort((a, b) => b[1] - a[1]).slice(0, 14);
    console.log(`PROF ${view} ${m}:00 ${on ? 'ONE CENTRE' : 'today     '} ${each.toFixed(1)} ms a picture: ${list.map(([name, us]) => `${name} ${(us / 1000 / pictures).toFixed(2)}`).join(', ')}`);
  }
  session.disconnect();
})().catch((error) => { console.error(error); process.exit(1); });
