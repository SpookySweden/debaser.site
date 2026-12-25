/* THE WHEEL PAST THE MAP, what its benches share: the page's own door (as Temp/INTO-THE-ROPE/page.cjs), the way switched on, galaxies by kind, the view put over one, and how wide a picture is by the CAMERA itself, not by the way's word. */
'use strict';
const { page, opt, view } = require('../INTO-THE-ROPE/page.cjs');
const wait = () => new Promise((go) => setTimeout(go, 0));
/** `toward`: the switch; `web`: INTO THE ROPE's, slow to make. */
async function stage({ toward = true, web = false, ...rest } = {}) {
  const p = await page({ on: web, w: 384, h: 216, ...rest });
  const lib = p.lib;
  if (toward) { p.act(lib('toward-words.ts').TOWARD_SAYS.on); for (let n = 0; n < 4; n += 1) await wait(); }
  const S = lib('sim.ts'), R = lib('road.ts'), G = p.e.lib('starfieldplus/sim.ts'), O = lib('dive.ts'), cos = () => p.state.cosmos;
  p.S = S; p.way = () => lib('toward-way.ts').wayNow(p.state); p.tick(2);
  /** How wide the picture is, in light-years, the map 2 billion at its widest: by the map's camera over galaxy `dot`, or the galaxy's own. */
  p.wide = (dot) => { const g = p.state.galaxy; if (p.state.rung === 'galaxy') { const c = G.galaxyCameraOf(g); return ((p.w * Math.hypot(c.x, c.y, c.z)) / c.focal) * lib('layout.ts').LY_PER_UNIT; } return (2e9 * Math.min(1, p.w / p.h / 2)) / 3 / S.placeZoom(cos(), dot); };
  p.where = (dot) => (p.state.rung === 'galaxy' ? R.middleCell(p.state.galaxy) : S.dotAt(cos(), dot, p.env));
  /** Galaxies of a kind alight and with life left, nearest the middle first. */
  p.dots = (kind, many = 8) => { const { cycle, rails } = cos(), traits = S.traitsOf(cycle), out = []; for (let i = 0; i < cycle.matter.n; i += 1) if (rails.matterIn[i] !== 1 && (traits[i] & 3) === kind && cycle.ignite[i] < rails.t - 0.03 && cycle.swallow[i] > rails.t + 0.06 && !lib('pair-map.ts').inMeeting(cos(), i)) out.push([Math.hypot(rails.matterX[i] - 1, rails.matterY[i] - 0.5), i]); return out.sort((a, b) => a[0] - b[0]).slice(0, many).map((d) => d[1]); };
  p.over = (dot, z, x = p.w / 2, y = p.h / 2) => { const cam = S.camForDot(cos(), dot, z, x, y, p.env); Object.assign(cos().root, { cam: { ...cam }, camTo: { ...cam }, aim: null }); p.env.pointer = { x, y, down: false }; };
  p.depth = () => O.depthOf(p.state, p.values);
  return p;
}
module.exports = { stage, opt, view, KINDS: ['dwarf', 'spiral', 'giant'] };
