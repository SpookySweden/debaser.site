// Red proof for Temp/check-profile-blocks.cjs (SPEC-profile-pages.md push 5a): each planted wrong rule, in a copy of the
// compiled module, must fail the check. The first failing line is printed, so the size plants show WHICH rule caught it:
// with only the words cap gone the check must fail on the words cap (the 12 KB cap still refusing), and with both gone
// on the 12 KB cap.
//   node Temp/red-profile-blocks.cjs   (after the check's compile line)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const WT = path.join(__dirname, '..');
const SRC = path.join(WT, 'Temp/profile-blocks-render');
const RED = path.join(WT, 'Temp/profile-blocks-red');
const file = 'lib/profile/layout.js';
const plants = [
  ['the old rule: every kind once (four TEXT BOXes refused)', ['const most = (0, exports.mostOf)(kind);', 'const most = 1;']],
  ['no count at all (a fifth TEXT BOX, a second FRAME let in)', ['if (placed === most + 1)', 'if (false)']],
  ['the title cap gone', ['if (clean.title.length > exports.TEXT_BOX_TITLE_MAX)', 'if (false)']],
  ['the words cap gone (must fail on the words cap: the 12 KB cap still refuses)', ['if (clean.words.length > exports.TEXT_BOX_WORDS_MAX)', 'if (false)']],
  [
    'the words cap and the 12 KB cap gone (must fail on the 12 KB cap)',
    ['if (clean.words.length > exports.TEXT_BOX_WORDS_MAX)', 'if (false)'],
    ['if (jsonBytes(checked.layout) > exports.MAX_LAYOUT_BYTES)', 'if (false)'],
  ],
  ['control characters kept', [".replace(CONTROL, '')", ''], ],
  ['a bad picture id kept', ['PICTURE_ID.test(entry.pictureId)', 'true']],
  ['half an emoji kept (code review, 2026-12-06)', [".replace(HALF, '')", '']],
];
let red = 0;
for (const [what, ...swaps] of plants) {
  fs.rmSync(RED, { recursive: true, force: true });
  fs.cpSync(SRC, RED, { recursive: true });
  const target = path.join(RED, file);
  let text = fs.readFileSync(target, 'utf8');
  const missing = swaps.find(([from]) => !text.includes(from));
  if (missing) {
    console.log(`PLANT NOT FOUND: ${what} (${missing[0]})`);
    process.exitCode = 1;
    continue;
  }
  for (const [from, to] of swaps) text = text.replace(from, to);
  fs.writeFileSync(target, text);
  const run = spawnSync(process.execPath, [path.join(WT, 'Temp/check-profile-blocks.cjs')], { env: { ...process.env, PROFILE_BLOCKS_CHECK_OUT: RED }, encoding: 'utf8' });
  const failed = run.status !== 0;
  if (failed) red += 1;
  const why = (run.stderr.match(/AssertionError \[ERR_ASSERTION\]: [^\n]*/) || [''])[0].slice(0, 140);
  console.log(`${failed ? 'RED  ' : 'GREEN'} ${what} | ${why}`);
}
fs.rmSync(RED, { recursive: true, force: true });
console.log(`red ${red}/${plants.length}`);
if (red !== plants.length) process.exitCode = 1;
