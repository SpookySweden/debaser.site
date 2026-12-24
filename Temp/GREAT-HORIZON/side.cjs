/*
 * THE DARK FROM ONE SIDE: one checkout's universe, stood at a moment and drawn, by the site's own engine (no browser). LEFT is a checkout of `main`, RIGHT this
 * branch. On both, for the film alone (FEEDBACK.md, 08:36Z), the web of the whole view goes on to every edge in one light: no dotted line, no dimmed strip.
 */
'use strict';
const path = require('node:path');
const HERE = path.join(__dirname, '..', '..');

const TO_EVERY_EDGE = (file, source) => {
  if (!file.endsWith('survey.ts')) return source;
  if (source.split('  if (edge <= 0) return;').length !== 2) throw new Error('survey.ts: the strips are laid elsewhere now');
  return source.replace('  if (edge <= 0) return;', '  return;');
};

/** `view`: whole (the key W) or rest (nothing touched) or free (a camera of its own, `cam`). `great`: numbers of GREAT changed, on the right. */
function side(dir, { n, minutes = 10, view = 'whole', from, w = 478, h = 270, great = {}, planted = null, cam = null }) {
  const { engine, random, png } = require(path.join(path.resolve(dir), 'Temp/THE-VIEW/load.cjs'));
  const e = engine((file, source) => TO_EVERY_EDGE(file, planted === null ? source : planted(file, source)));
  const D = e.lib('cyclical/drawing-in.ts');
  Object.assign(D.DRAWN, { on: true, from: 0 });
  if (D.GREAT !== undefined) Object.assign(D.GREAT, great);
  const GROUND = e.lib('theme.ts').themeGround('signal', true);
  const V = e.V.surveyEngine;
  const values = e.values({ minutes });
  const env = { w, h, pointer: null, solids: [{ x0: 0, x1: w, y0: 0, y1: 9 }, { x0: 0, x1: w, y0: h - 11, y1: h }], random: random(7), ground: GROUND };
  e.clock.now = e.moment(n, from, minutes) - 4000;
  const state = V.init(env, values);
  const px = new Uint32Array(w * h);
  const steps = (k, ms) => { for (let j = 0; j < k; j += 1) { e.clock.now += ms; V.step(state, values, env); } };
  if (view === 'whole') { V.action(state, 'survey', values, env); steps(120, 1000 / 60); }
  const draw = () => { px.fill(0); V.render(state, values, px, e.palette, env); return px; };
  return {
    e, D, V, state, env, values, px, GROUND, png, w, h, draw, steps,
    lit: () => px.reduce((k, p) => k + (p !== 0 && p !== GROUND ? 1 : 0), 0),
    /** The moment `f` (over 1: the next cycle), drawn. `cam`: the web's camera put there first. */
    at(f, put = cam, k = 2) {
      const to = e.moment(n, f, minutes);
      steps(k, (to - e.clock.now) / k);
      if (put !== null) { const c = typeof put === 'function' ? put(state) : put; Object.assign(state.cosmos.root, { cam: { ...c }, camTo: { ...c }, roamed: true, lag: 0 }); }
      return draw();
    },
  };
}
const clock = (f) => { const s = Math.floor(((f % 1) * 3600) + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
module.exports = { side, clock, HERE };
