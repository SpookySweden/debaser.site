/* The hand's rolls out past the map while no web comes at all: how far the view gives, step by step (seconds of work: the helper is a dumb one). node Temp/WAY-OUT/trace.cjs */
'use strict';
const view = require('../THE-VIEW/load.cjs'), e = view.engine(null), lib = (f) => e.lib(`cyclical/${f}`), T = lib('web-thread.ts'), J = lib('out-journey.ts'), S = lib('survey.ts'); T.registerWebThread(() => ({ postMessage() {}, terminate() {} }));
const V = J.outEngine, values = e.values({ detail: 'high', minutes: 60 }), env = { w: 96, h: 54, pointer: null, solids: [], random: view.random(7), ground: 0xff050703, still: false }; e.clock.now = e.moment(480, 27 / 60, 60);
const state = V.init(env, values), tick = (k) => { for (let i = 0; i < k; i += 1) { e.clock.now += 1000 / 60; V.step(state, values, env); } };
V.action(state, 'survey', values, env); tick(110); let n = 0; while (!S.charted(state)) { tick(1); n += 1; } tick(3); console.log('charted after', n, S.charted(state), 'minute', state.cosmos.rails.f * 60);
for (let i = 0; i < 3; i += 1) V.action(state, 'wheel-out', values, env); const o = J.outOf(state); console.log('to', o.to, 'k', o.pose.k); for (let i = 0; i < 12; i += 1) { tick(i < 6 ? 1 : 30); console.log(i, 'k', o.pose.k.toFixed(5), 'to', o.to.toFixed(3), 'goes', o.goes.toFixed(5), 'waits', o.waits, 'home', o.home, 'charted', S.charted(state)); }
