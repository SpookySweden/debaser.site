/* INTO THE ROPE as the page runs it, in plain node: the page of ONE CLOTH (`Temp/ONE-CLOTH/page.cjs`: the door, its steps, its helpers, what they made kept beside) with the web under the map alone, and what this lane's benches and its check call. */
'use strict';
const one = require('../ONE-CLOTH/page.cjs'), { opt, view } = one;
/** `slow`: how many times slower the helpers are than a usual machine's; `on`: the switch; `skip`: a picture every so many steps. */
async function page({ slow = 1, on = true, skip = 1, ...rest } = {}) {
  const its = await one.page({ ...rest, slow, under: on, out: false }), { tick } = its, words = its.lib('under-words.ts');
  its.words = words; its.tick = (k = 1, draws = true) => tick(k, draws ? skip : 0);
  /** Rolled so many notches with the pointer on a cell. */
  its.roll = (way, x, y, steps = 14) => { its.env.pointer = { x, y, down: false }; its.act(way > 0 ? 'wheel-in' : 'wheel-out'); its.tick(steps); return its; };
  its.say = (yes) => its.act(yes ? words.SAYS.on : words.SAYS.off);
  /** Today's picture for a moment, with the web kept: the door shut or open. */
  its.gate = (open) => { const U = its.pane(); U.PANE.shut = !open; };
  return its;
}
page.asked = one.page.asked;
module.exports = { page, opt, view };
