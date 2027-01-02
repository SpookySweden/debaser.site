/*
 * UPDATES IN BUNDLES (scripts/host/bundle-wait.cjs): at most one switch every 30 minutes, bundle.now for a mend. The clock
 * and the sleeping are stand-ins; the files are real, in a folder of their own.
 *   node Temp/check-bundle-wait.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { BUNDLE_MS, waitForBundle } = require(process.env.BUNDLE_FILE || path.join(__dirname, '..', 'scripts', 'host', 'bundle-wait.cjs'));

const host = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-'));
fs.mkdirSync(path.join(host, 'logs'));
const at = (name) => path.join(host, name);
const note = at('logs/bundle-wait.json');
let claims = 0;
const ok = (what, that) => { assert.ok(that, what); claims += 1; console.log(`ok   ${what}`); };
const min = 60000;
const T = Date.parse('2027-01-02T10:00:00Z');
function run(lastAgo, during = () => {}) {
  let now = T;
  let slept = 0;
  let touched = 0;
  const said = [];
  let noted = null;
  const waited = waitForBundle({
    host, lastAt: T - lastAgo, log: (line) => said.push(line), touch: () => { touched += 1; }, now: () => now,
    sleep: (ms) => { now += ms; slept += ms; if (!noted && fs.existsSync(note)) noted = JSON.parse(fs.readFileSync(note, 'utf8')); during(slept); },
  });
  return { waited, slept, touched, said: said.join(' | '), noted };
}

ok('a bundle is half an hour', BUNDLE_MS === 30 * min);
const soon = run(10 * min);
ok('ten minutes after a switch it waits the other twenty', soon.waited && soon.slept === 20 * min);
ok('while it waits the lock is kept fresh and a note says till when', soon.touched > 50 && soon.noted?.until === '2027-01-02T10:20:00.000Z' && soon.noted.pid === process.pid);
ok('and says when in the log', /waits till 10:20Z/.test(soon.said));
ok('and the note is gone afterwards', !fs.existsSync(note));
ok('31 minutes after a switch it does not wait', !run(31 * min).waited);
ok('after a build that failed (no time of a switch) it does not wait: the mend builds at once', !waitForBundle({ host, lastAt: 0, sleep: () => { throw new Error('slept'); } }) && !waitForBundle({ host, lastAt: NaN, sleep: () => { throw new Error('slept'); } }));
ok('a time in the future is not waited on', !run(-5 * min).waited);
fs.writeFileSync(at('bundle.now'), '');
const urgent = run(1 * min);
ok('bundle.now: the next build goes at once', !urgent.waited && urgent.slept === 0);
ok('and uses the file up', !fs.existsSync(at('bundle.now')));
const midway = run(1 * min, (slept) => { if (slept >= 3 * min) fs.writeFileSync(at('bundle.now'), ''); });
ok('bundle.now laid down while it waits: it goes within seconds', midway.waited && midway.slept <= 3 * min + 10000 && !fs.existsSync(at('bundle.now')));
fs.writeFileSync(at('bundle.off'), '');
ok('bundle.off: no bundling, and the file stays', !run(1 * min).waited && fs.existsSync(at('bundle.off')));
fs.rmSync(host, { recursive: true, force: true });
console.log(`${claims}/${claims} checks passed: updates in bundles`);
