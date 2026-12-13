// Frame cost in the flight: harness ms a frame, TODAY against the new, on the compiles make-r5.cjs left in Temp/api-lane/bounce-r5-tmp.
const path = require('node:path');
const os = require('node:os');
const harness = require('./motion-harness.cjs');
const TMP = path.join('Temp', 'api-lane', 'bounce-r5-tmp');
function run(dir) {
  const h = harness(dir, 1169, [640, 360]);
  h.at(0);
  for (let i = 0; i < 20; i += 1) h.frame(100);
  const t0 = process.hrtime.bigint();
  const N = 120;
  for (let i = 0; i < N; i += 1) h.frame(100); // 12 s of the 14.4 s flight
  return Number(process.hrtime.bigint() - t0) / 1e6 / N;
}
const res = { today: [], mine: [] };
for (let r = 0; r < 3; r += 1) {
  res.today.push(run(path.join(TMP, 'today-out')));
  res.mine.push(run(path.join(TMP, 'mine-out')));
}
console.log(os.cpus()[0].model, os.hostname());
console.log('ms a frame in the flight (640x360, 3 runs): today', res.today.map((v) => v.toFixed(2)).join(' '), '| new', res.mine.map((v) => v.toFixed(2)).join(' '));
