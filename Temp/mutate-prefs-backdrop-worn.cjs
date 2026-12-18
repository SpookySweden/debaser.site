// R1206-20's plants, shown red: each breaks one promise in a copy of BackdropChoice or backdrop-rows.ts (the real files are
// never touched) and Temp/check-prefs-backdrop-worn.cjs, pointed at the copy (PREFSWORN_COMPONENT_SRC / PREFSWORN_ROWS_SRC), must
// fail. Unplanted it must be green first. The first step is today's BackdropChoice with only `export` added (B shows pressed).
//   node Temp/mutate-prefs-backdrop-worn.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const ROOT = path.join(__dirname, '..');
const CHECK = path.join(__dirname, 'check-prefs-backdrop-worn.cjs');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const COMPONENT = read('app/components/PreferencesWindow.tsx');
const ROWS = read('app/lib/ui/backdrop-rows.ts');

const TAG_OPEN = '<span data-backdrop-worn-tag={backdrop.id}';
const TAG_CLOSE = 'THEIR LOOK\n              </span>';

const PLANTS = [
  { name: 'pressed from the drawn state again', file: 'rows', from: ['pressed: rowId === rows.saved'], to: ['pressed: rowId === rows.drawn'] },
  { name: 'the filled key from the drawn state (aria-pressed still right)', file: 'component', from: ["backdropRowMarks(rows, backdrop.id).pressed ? 'key key-fill"], to: ["rows.drawn === backdrop.id ? 'key key-fill"] },
  { name: 'the tag on his own row', file: 'rows', from: ['tagged: rowId === rows.drawn &&'], to: ['tagged: rowId === rows.saved &&'] },
  { name: 'the tag shown with nothing worn', file: 'rows', from: ['tagged: rowId === rows.drawn && rows.drawn !== rows.saved'], to: ['tagged: rowId === rows.drawn'] },
  { name: 'the tag shown when the objects differ, not the ids (his own B worn is tagged)', file: 'rows', from: ['rows.drawn !== rows.saved }'], to: ['backdropState() !== savedBackdropState() }'] },
  { name: 'the subscription to the worn change dropped (subscribeToSavedBackdrop)', file: 'rows', from: ['export const subscribe = subscribeToBackdrop;', 'savedBackdropState, subscribeToBackdrop,'], to: ['export const subscribe = subscribeToSavedBackdrop;', 'savedBackdropState, subscribeToSavedBackdrop,'] },
  { name: 'the snapshot a new object on every call', file: 'rows', from: ['if (last === null || last.saved !== saved || last.drawn !== drawn) last = { saved, drawn };'], to: ['last = { saved, drawn };'] },
  { name: 'the snapshot kept while only his own changed', file: 'rows', from: ['last.saved !== saved || '], to: [''] },
  { name: "a row's press made with 'account' (the wearing stays)", file: 'component', from: ['onClick={() => setBackdrop(backdrop.id)}'], to: ["onClick={() => setBackdrop(backdrop.id, 'account')}"] },
  { name: "the tag's space not kept: hidden while untagged", file: 'component', from: ["tagged ? '' : 'invisible'"], to: ["tagged ? '' : 'hidden'"] },
  { name: "the tag's space not kept: rendered only while tagged", file: 'component', from: [TAG_OPEN, TAG_CLOSE], to: ['{backdropRowMarks(rows, backdrop.id).tagged ? ' + TAG_OPEN, TAG_CLOSE + ' : null}'] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prefsworn-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const firstError = (r) => (r.stderr.split('\n').find((l) => /ERR_ASSERTION\]:/.test(l)) || r.stderr.split('\n').find((l) => /Error/.test(l)) || '').trim().slice(0, 120);

let bad = 0;
const base = run({});
if (base.status !== 0) {
  console.log('UNPLANTED CHECK IS NOT GREEN:\n' + base.stdout + base.stderr);
  process.exit(1);
}
console.log('unplanted: green. ' + base.stdout.trim());

// Today's code: the committed BackdropChoice with `export` added, and the committed imports.
const git = spawnSync('git', ['show', 'HEAD:app/components/PreferencesWindow.tsx'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 50_000_000 });
if (git.status === 0) {
  const today = git.stdout.replace(/\r\n/g, '\n').replace('\nfunction BackdropChoice() {', '\nexport function BackdropChoice() {');
  if (today.includes('export function BackdropChoice')) {
    const file = path.join(dir, 'today.tsx');
    fs.writeFileSync(file, today);
    const r = run({ PREFSWORN_COMPONENT_SRC: file });
    if (r.status === 0) { console.log("TODAY'S CODE STAYED GREEN"); bad += 1; }
    else console.log(`today's code red: ${firstError(r)}`);
  } else { console.log("TODAY'S CODE: no BackdropChoice found (the commit already has the change?)"); }
}

PLANTS.forEach((p, k) => {
  let text = p.file === 'rows' ? ROWS : COMPONENT;
  let ok = true;
  p.from.forEach((from, i) => {
    if (!text.includes(from)) { ok = false; return; }
    text = text.split(from).join(p.to[i]);
  });
  if (!ok) { console.log(`PLANT ${k + 1} NOT APPLIED (text not found): ${p.name}`); bad += 1; return; }
  const file = path.join(dir, p.file === 'rows' ? 'rows.ts' : 'component.tsx');
  fs.writeFileSync(file, text);
  const r = run(p.file === 'rows' ? { PREFSWORN_ROWS_SRC: file } : { PREFSWORN_COMPONENT_SRC: file });
  if (r.status === 0) { console.log(`PLANT ${k + 1} STAYED GREEN: ${p.name}`); bad += 1; }
  else console.log(`plant ${k + 1} red: ${p.name}  (${firstError(r)})`);
});
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? `all ${PLANTS.length} plants red` : `${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
