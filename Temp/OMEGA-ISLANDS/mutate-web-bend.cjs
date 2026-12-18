/** Plants for check-web-bend: each breaks web-bend.ts one way; the check must fail on every one. Run: node Temp/OMEGA-ISLANDS/mutate-web-bend.cjs */
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawnSync } = require('node:child_process');
const SRC = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'web-bend.ts');
const text = fs.readFileSync(SRC, 'utf8');
const plants = [
  ['pushes the web away instead of pulling it in', (t) => t.replace('(d + PULL * reach * pull * e) / d', '(d - PULL * reach * pull * e) / d')],
  ['touches the disc (no clear cell)', (t) => t.replace('if (d2 <= clear2 || d2 >= reach2) continue;', 'if (d2 >= reach2) continue;').replace('if (d <= clear || d >= reach) {', 'if (d >= reach) {')],
  ['pulls from POINT B on', (t) => t.replace('if (f >= STILL_FROM || f < LIT_FROM) return 0;\n  const list', 'if (f < LIT_FROM) return 0;\n  const list')],
  ['pulls a hole that took nothing', (t) => t.replace('return taken > 0 ? 1 - Math.exp(-taken / TAKES) : 0;', 'return 1 - Math.exp(-(taken + 1) / TAKES);')],
  ['does not wind', (t) => t.replace('const turn = wind * SWIRL * pull * e;', 'const turn = 0;')],
  ['reaches past half the screen', (t) => t.replace('export const REACH_FRAME = 0.5;', 'export const REACH_FRAME = 1.4;')],
];
let missed = 0;
for (const [name, edit] of plants) {
  const planted = edit(text);
  if (planted === text) { console.log('PLANT DID NOT APPLY:', name); missed += 1; continue; }
  const file = path.join(os.tmpdir(), `web-bend-plant-${process.pid}.ts`);
  fs.writeFileSync(file, planted);
  const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-web-bend.cjs')], { env: { ...process.env, WEB_BEND_SRC: file }, encoding: 'utf8' });
  fs.unlinkSync(file);
  const caught = run.status !== 0;
  console.log(caught ? 'caught ' : 'MISSED ', name, caught ? '(' + ((run.stderr.match(/AssertionError[^\n]*/) || [''])[0]).slice(0, 110) + ')' : '');
  if (!caught) missed += 1;
}
if (missed > 0) { console.log(missed + ' plant(s) not caught'); process.exit(1); }
console.log('ALL PLANTS CAUGHT');
