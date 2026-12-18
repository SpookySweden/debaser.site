// Red proof for Temp/check-export-page.cjs (SPEC-download-my-things.md push 3): each plant, in a copy of the compiled page
// module, takes out one guard, and the check must go red on it. A control run on the untouched copy must stay green.
//   (compile as the check's header says, then)   node Temp/export/mutate-export-page.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'Temp', 'out-export-page');
const RED = path.join(ROOT, 'Temp', 'out-export-page-red');
const TAIL = 'lib/export/open-me.js';

const LOCAL_TIME = "(() => { const d = new Date(time); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; })()";

const plants = [
  ['escaping off', [[".replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\"/g, '&quot;').replace(/'/g, '&#39;')", '']]],
  ['a heading dropped (YOUR LETTERS)', [['<h2 id="part-${esc(slug(part.key))}">${esc(part.title)}</h2>${notes.join(\'\')}', '${part.key === \'letters\' ? \'\' : `<h2 id="part-${esc(slug(part.key))}">${esc(part.title)}</h2>`}${notes.join(\'\')}']]],
  ['NOTHING YET for a failed part', [['else if (!failed)', 'else if (true)']]],
  ['TO WHOM naming the member instead of the other person', [["plain(id) !== me)", 'plain(id) === me)']]],
  ['a script tag added', [['\'<meta name="robots" content="noindex">\',', '\'<meta name="robots" content="noindex">\', \'<script>1</script>\',']]],
  ['a remote font', [["'*{box-sizing:border-box}',", "'@import url(https://fonts.example.test/x.css);', '*{box-sizing:border-box}',"]]],
  ['a link to a left-out file', [['NOT IN THE ZIP. ${esc(left.why)}</p>', 'NOT IN THE ZIP. ${esc(left.why)}</p><a href="${esc(zipPath(plain(left.id)))}">file</a>']]],
  ["a picture's folder put in front of its name again", [['const href = zipPath(plain(file.name));', "const href = zipPath(plain(file.folder) + '/' + plain(file.name));"]]],
  ['an ink under 4.5:1 (body words in the paper colour)', [['background:var(--color-paper);color:var(--color-ink);', 'background:var(--color-paper);color:var(--color-paper);']]],
  ['the made and kept sides swapped', [["part.side === 'made'", "part.side === 'TMP'"], ["part.side === 'kept'", "part.side === 'made'"], ["part.side === 'TMP'", "part.side === 'kept'"]]],
  ['a part with no renderer of its own dropped from the page', [['((_ctx, each) => each.map(plainRow).join(\'\'))', "((_ctx, each) => '')"]]],
  ['local time instead of UTC', [["${new Date(time).toISOString().slice(0, 16).replace('T', ' ')} UTC", `\${${LOCAL_TIME}} UTC`]]],
];

function run() {
  return spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-export-page.cjs')], {
    env: { ...process.env, EXPORT_PAGE_OUT: RED },
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

let bad = 0;
fs.rmSync(RED, { recursive: true, force: true });
fs.cpSync(SRC, RED, { recursive: true });
const control = run();
console.log(`${control.status === 0 ? 'ok  ' : 'BAD '} control: the untouched copy is ${control.status === 0 ? 'green' : 'RED'}`);
if (control.status !== 0) bad += 1;

for (const [what, swaps] of plants) {
  fs.rmSync(RED, { recursive: true, force: true });
  fs.cpSync(SRC, RED, { recursive: true });
  const file = path.join(RED, TAIL);
  let text = fs.readFileSync(file, 'utf8');
  let applied = true;
  for (const [from, to] of swaps) {
    if (!text.includes(from)) applied = false;
    text = text.split(from).join(to);
  }
  if (!applied) {
    console.log(`BAD  ${what}: the plant did not apply (the compiled text changed)`);
    bad += 1;
    continue;
  }
  fs.writeFileSync(file, text);
  const result = run();
  const steps = (result.stdout.match(/^  ok /gm) ?? []).length;
  const why = `${result.stderr}`.split('\n').find((line) => /Error|failed|must|Expected|is not/.test(line)) ?? '';
  if (result.status === 0) {
    console.log(`BAD  ${what}: the check stayed GREEN`);
    bad += 1;
  } else console.log(`red  ${what} (after ${steps} steps) ${why.trim().slice(0, 140)}`);
}
fs.rmSync(RED, { recursive: true, force: true });
console.log(bad === 0 ? `all ${plants.length} plants went red, the control stayed green` : `${bad} problem(s)`);
process.exitCode = bad === 0 ? 0 : 1;
