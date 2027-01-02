// THE FLEET'S PLAN (2027-01-02): one plan at a time, its answer shared between senders with the same files.
//   node Temp/check-fleet-plan.cjs
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { planOnce } = require('../scripts/fleet-plan.cjs');

let bad = 0;
let claims = 0;
const ok = (what, that) => { claims += 1; if (!that) bad += 1; console.log(`${that ? 'ok  ' : 'FAIL'} ${what}`); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-'));
let made = 0;
const make = () => { made += 1; return `plan ${made}`; };
const first = planOnce({ key: 'a', make, dir });
ok('the same files asked again take the kept plan', planOnce({ key: 'a', make, dir }) === first && made === 1);
ok('other files are planned afresh', planOnce({ key: 'b', make, dir }) === 'plan 2');
fs.writeFileSync(path.join(dir, 'lock'), '999999');
const old = new Date(Date.now() - 60000);
fs.utimesSync(path.join(dir, 'lock'), old, old);
ok('a holder that is gone is passed over', planOnce({ key: 'c', make, dir, sleep: () => { throw new Error('waited'); } }) === 'plan 3');
fs.writeFileSync(path.join(dir, 'lock'), String(process.pid));
let now = Date.now();
let slept = 0;
ok('a holder that stays is waited for, then the sender makes its own', planOnce({ key: 'd', make, dir, waitMs: 3000, now: () => now, sleep: (ms) => { now += ms; slept += ms; } }) === 'plan 4' && slept >= 3000);
fs.rmSync(dir, { recursive: true, force: true });
console.log(`\n${claims - bad}/${claims} checks passed: the fleet's one plan`);
process.exit(bad ? 1 : 0);
