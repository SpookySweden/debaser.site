/*
 * A GALAXY FALLS WITH ITS WHOLE BODY: the live map with the new holes, and the law of `whole-fall.ts` called from the one place agreed for it (`ringOf`), put in here as the file is read until it stands there. `open(body, universe, minute)`; `holeOf(p, M)`: the holes by how large they are.
 */
'use strict';
const kit = require('../black-holes/kit.cjs');
const MAP = 'one-hole-map.ts', AFTER = '      if (t < LIT_FROM || ask.one(i)) continue;\n';
const CALL = `${AFTER}      // (A galaxy that is large against its hole falls with its whole body: more stars of it, which keep their width.)
      if (own.r >= WHOLE_FALL.least[0] && f - t < WHOLE_FALL.life + WHOLE_FALL.longer + RING.lag * 3 * FALL) {
        if (Number.isNaN(fell[q * 2])) {
          const { x, y } = fellThere(cycle, meals, body, n, i, t - FALL, flat);
          fell[q * 2] = x;
          fell[q * 2 + 1] = y;
        }
        const [ax, ay] = [fell[q * 2] * ux, fell[q * 2 + 1] * uy];
        // (Its real size: as it is seen it may hang four times as near as the hole.)
        const [wide, deep] = [ask.size(i), ask.deep === undefined ? 1 : ask.deep(i)];
        const real = wide / deep / own.r;
        const whole = fallsWhole(real, Math.sqrt(ax * ax + ay * ay) / own.r);
        if (whole > 0) {
          if (fast) lay();
          const as = f - t > FALL * 0.5 ? 1 : deep;
          Object.assign(MEAL, { id: i + 1, at: t * seconds, fall: FALL * seconds, dx: ax, dy: ay, size: wide, beam: 0, comes: ask.near === true ? cameOver(f - t + FALL, seconds) : 1, mx: as === 1 ? 0 : (own.x + own.hx + ax - ask.w / 2) * (as - 1), my: as === 1 ? 0 : (own.y + own.hy + ay - ask.h / 2) * (as - 1) });
          layWhole(own, MEAL, f * seconds, whole, seconds, real);
          if (fast) begin(own, LIKE, f * seconds, seconds, CLIP.w, CLIP.h);
        }
      }
`;
/** The call put in; \`more\`: [file, from, to] of a planted fault. */
const edit = (more = null, last = null) => (file, text) => {
  const name = file.replace(/\\/g, '/').split('/').pop();
  if (name === MAP && !text.includes("from './whole-fall'")) { if (text.split(AFTER).length !== 2) throw new Error('the place has moved'); text = text.replace(AFTER, () => CALL).replace("import { ", "import { fallsWhole, layWhole, WHOLE_FALL } from './whole-fall';\nimport { "); }
  if (more !== null && name === more[0]) { if (text.split(more[1]).length !== 2) throw new Error(`not there once: ${more[1]}`); text = text.replace(more[1], () => more[2]); }
  return last === null ? text : last(file, text);
};
function open(body, N, M, more = null, last = null) { const p = kit.page(true, N, M, edit(more, last)); p.own.lib('cyclical/whole-fall.ts').WHOLE_FALL.on = body; return p; }
/** The map without the call, whether it stands in the file by now or not. */
const without = (N, M) => kit.page(true, N, M, (file, text) => (file.replace(/\\/g, '/').endsWith(`/${MAP}`) ? text.replace(CALL, () => AFTER) : text));
module.exports = { ...kit, open, without };
