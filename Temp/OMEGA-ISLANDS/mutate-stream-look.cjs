/** Plants for check-stream-look: each breaks stream-look.ts one way; the check must fail on every one. Run: node Temp/OMEGA-ISLANDS/mutate-stream-look.cjs */
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawnSync } = require('node:child_process');
const SRC = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'stream-look.ts');
const text = fs.readFileSync(SRC, 'utf8');
const plants = [
  ['a stream during THE LEAN', (t) => t.replace('if (s > STAGE_S.lean) return null;', '')],
  ['a stream at the take itself', (t) => t.replace('if (!(left > 0) || left > LEAD) return null;', 'if (left > LEAD) return null;')],
  ['a grain on the disc (the ring end moved inside it and the guard gone)', (t) => t.replace('if ((x - hx) * (x - hx) + (y - hy) * (y - hy) <= (r + 1) * (r + 1)) continue;', '').replace('export const END_AT = 3;', 'export const END_AT = -4;')],
  // (POINT B and dawn: every swallow is over by 0.845, so the guard there is a second lock on data that already says none; no plant can show it.)
  ['the cap picks from the whole universe (a hole off screen counts)', (t) => t.replace('if (!showsHole(k) && !showsGalaxy(i)) continue;', '')],
  ['the cull looks at the hole only (a galaxy in view with its hole off screen draws nothing)', (t) => t.replace('if (!showsHole(k) && !showsGalaxy(i)) continue;', 'if (!showsHole(k)) continue;')],
  ['skip ignored (HOME torn)', (t) => t.replace('if (skip !== undefined && skip(i)) continue;', '')],
  ['a solid line (every slot kept)', (t) => t.replace('if (luck(id * 7 + 1, j) >= keep) continue;', '')],
  ['a pair is one colour', (t) => t.replace('strand = luck(id * 7 + 4, j) < 0.5 ? 0 : 1;', 'strand = 0;')],
  ['the flow stands still', (t) => t.replace('const flow = st.phase - Math.floor(st.phase);', 'const flow = 0;')],
];
let missed = 0;
for (const [name, edit] of plants) {
  const planted = edit(text);
  if (planted === text) { console.log('PLANT DID NOT APPLY:', name); missed += 1; continue; }
  const file = path.join(os.tmpdir(), `stream-look-plant-${process.pid}.ts`);
  fs.writeFileSync(file, planted);
  const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-stream-look.cjs')], { env: { ...process.env, STREAM_LOOK_SRC: file }, encoding: 'utf8' });
  fs.unlinkSync(file);
  const caught = run.status !== 0;
  console.log(caught ? 'caught ' : 'MISSED ', name, caught ? '(' + ((run.stderr.match(/AssertionError[^\n]*/) || [''])[0]).slice(0, 110) + ')' : '');
  if (!caught) missed += 1;
}
if (missed > 0) { console.log(missed + ' plant(s) not caught'); process.exit(1); }
console.log('ALL PLANTS CAUGHT');
