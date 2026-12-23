// The site's own readable ground on draw.cjs's strict meter, to set the looks beside: only ground that has gone by a cell or more, across the same drag.
//   node Temp/ground-styles/today.cjs green-high
const { load, fly } = require('../terrain-readable/lib.cjs');
const { keep, whereIn, far } = require('../terrain-readable/flicker.cjs');
const { VIEWS } = require('./draw.cjs');
const name = process.argv[2];
const gap = name.endsWith('orbit') ? 4 : 6;
let first = null;
fly(load(), { ...VIEWS[name], path: 'drag', frames: 1 + gap, skip: 40, W: 480, H: 270, clouds: false }, (f) => {
  if (f.n === 0) first = keep(f);
  if (f.n !== gap) return;
  const now = keep(f);
  let went = 0;
  let wrong = 0;
  for (let i = 0; i < now.px.length; i += 1) {
    if (Number.isNaN(now.P[i * 3])) continue;
    const j = whereIn(first, now, i);
    if (j < 0 || j === i) continue;
    went += 1;
    if (far(now.px[i], first.px[j]) >= 4) wrong += 1;
  }
  console.log(JSON.stringify({ view: name, today: +((100 * wrong) / went).toFixed(2), cells: went }));
});
