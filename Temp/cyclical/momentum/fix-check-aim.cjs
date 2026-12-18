// check-omega-event-momentum, part 5: since GL6b (ad58aedd) the resting view shows the middle third of a universe spread three
// times apart, and at the test's pulse no hole sits there: "no holes lit at all" was the picture with no hole in it, not a lost
// light (the probe: 25 holes drawn, the ring's light 0.75 at its peak, 0 cells of it in view). The camera is now put on the
// biggest hole, the same in all three copies, as a drag would put it.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-omega-event-momentum.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("  const first = pulseAt - 600;\n  hA.atMs(first);\n  hB.atMs(first);\n  hG.atMs(first);\n",
`  const first = pulseAt - 600;
  // (GL6b, 2026-12-18: the resting view is the middle third of a universe spread three times apart, and at this pulse no hole
  // is in it. The camera goes to the biggest hole there, in all three copies alike, as a drag would take it.)
  const aim = (hh) => {
    hh.atMs(first - 1200);
    const { root, rails } = hh.state.cosmos;
    let big = -1;
    for (let k = 0; k < rails.holeMass.length; k += 1) if (rails.holeMass[k] > 0 && (big < 0 || rails.holeMass[k] > rails.holeMass[big])) big = k;
    assert.ok(big >= 0, 'no hole born to aim at');
    const to = { ...root.cam, x: rails.holeX[big], y: rails.holeY[big] };
    Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
    hh.atMs(first);
    return big;
  };
  const aimed = [hA, hB, hG].map(aim);
  assert.ok(aimed[0] === aimed[1] && aimed[1] === aimed[2], \`the three copies aim at different holes (\${aimed})\`);
`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
