/*
 * The block (`cyclical/block.ts`) run in plain node: THE-VIEW's loader, with the helper thread stood in for by its own handler,
 * answering at once. A made block is kept, so that several skies of one cycle make it once.
 */
'use strict';
const view = require('../THE-VIEW/load.cjs');

/** `planted`: a fault put in on purpose, `(file, source) => source`. */
function block(planted = null) {
  const e = view.engine(planted);
  const T = e.lib('cyclical/block-thread.ts');
  const B = e.lib('cyclical/block.ts');
  const L = e.lib('cyclical/block-life.ts');
  const F = e.lib('cyclical/block-fields.ts');
  const R = e.lib('cyclical/rails.ts');
  const { BLOCK, blockLines } = e.lib('cyclical/block-words.ts');
  const handle = T.makeBlockHelper();
  // (`quiet`: asked, it says nothing, so that a frame timed is the frame alone.)
  // (`broken`: it answers that it failed. `ended`: how many were stopped. `starter`: what the page registers.)
  const made = { ms: [], placed: [], asked: 0, quiet: false, broken: false, ended: 0 };
  made.starter = () => {
    const worker = {
      onmessage: null,
      onerror: null,
      terminate: () => {
        made.ended += 1;
      },
      postMessage: (asked) => {
        made.asked += 1;
        if (made.quiet) return;
        if (made.broken) return void worker.onmessage({ data: { type: 'failed', id: asked.id, message: 'broken on purpose' } });
        const { reply } = handle(asked);
        if (reply.type === 'places') {
          made.ms.push(reply.madeMs);
          made.placed.push(reply.placedMs);
        } else throw new Error(reply.message);
        worker.onmessage({ data: reply });
      },
    };
    return worker;
  };
  T.registerBlockThread(made.starter);
  return { ...e, T, B, L, F, R, BLOCK, blockLines, made };
}

/** A sky at share `f` of cycle `n` (cycles of `minutes`), on a grid, through the engine the page runs. */
function sky(e, { n = 424, f = 0.45, w = 384, h = 216, minutes = 60, solids = [], ground = 0, still = false, detail = 'high', engine = e.B.blockEngine } = {}) {
  const values = e.values({ detail, minutes });
  e.clock.now = e.moment(n, f, minutes);
  const env = { w, h, pointer: null, solids, random: view.random(7), ground, still };
  const state = engine.init(env, values);
  const pixels = new Uint32Array(w * h);
  const run = { env, state, values, pixels, n };
  run.step = (count = 1, dt = 1000 / 60) => {
    for (let k = 0; k < count; k += 1) {
      e.clock.now += dt;
      engine.step(state, values, env);
    }
  };
  run.draw = () => {
    pixels.fill(0);
    engine.render(state, values, pixels, e.palette, env);
    return pixels.slice();
  };
  run.act = (name) => engine.action(state, name, values, env);
  run.at = (share) => {
    e.clock.now = e.moment(n, share, minutes);
  };
  /** What it says, or last said (it says nothing when nothing has changed). */
  let last = null;
  run.says = () => (last = engine.marks(state, values, env)?.block ?? last);
  return run;
}

module.exports = { ...view, block, sky };
