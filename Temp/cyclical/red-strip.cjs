// The coordinator's two picture fixes on push 1 (R1206-08), shown red first: each plant puts one old rule back into
// app/globals.css, runs the CYCLICAL drive's SANDBOX step (`--sandbox-only`) on a mock dev server, and must fail on its own
// assert; the file is put back after each, whatever happens. Heavy (a dev server and a browser per plant): through heavy-step.
//   node Temp/cyclical/red-strip.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const CSS = path.join(ROOT, 'app', 'globals.css');
const original = fs.readFileSync(CSS, 'utf8');

const PLANTS = [
  {
    name: 'the phase words cut with an ellipsis (one line, as before)',
    from: '  text-align: center;\n  white-space: normal;\n}',
    to: '  text-align: center;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}',
    expect: /every phase's words read whole/,
  },
  {
    name: "the dock's row kept in SANDBOX (as before)",
    from: 'html[data-sandbox] [data-dock],\nhtml[data-sandbox] [data-dock] * {\n  visibility: hidden;\n}',
    to: 'html[data-sandbox] [data-dock] {\n  visibility: visible;\n}\n\nhtml[data-sandbox] [data-dock-window] {\n  visibility: hidden;\n}',
    // The old block whole: the dock left out of the rule that hides the page's children, then shown.
    also: [':not([data-sandbox-keep]):not(.z-cursor)', ':not([data-sandbox-keep]):not([data-dock]):not(.z-cursor)'],
    expect: /the dock's row goes with the windows/,
  },
];

let failed = 0;
try {
  for (const plant of PLANTS) {
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    const from = plant.from.replace(/\n/g, eol);
    if (!original.includes(from)) {
      console.log(`NOT PLANTED  ${plant.name}: its text is not in globals.css`);
      failed += 1;
      continue;
    }
    let planted = original.replace(from, plant.to.replace(/\n/g, eol));
    if (plant.also !== undefined) {
      if (!planted.includes(plant.also[0])) {
        console.log(`NOT PLANTED  ${plant.name}: its second text is not in globals.css`);
        failed += 1;
        continue;
      }
      planted = planted.replace(plant.also[0], plant.also[1]);
    }
    fs.writeFileSync(CSS, planted);
    const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-cyclical.cjs', '--sandbox-only'], { cwd: ROOT, encoding: 'utf8', timeout: 15 * 60_000 });
    fs.writeFileSync(CSS, original);
    const out = `${run.stdout}\n${run.stderr}`;
    fs.writeFileSync(path.join(__dirname, `red-strip-${PLANTS.indexOf(plant) + 1}.log`), `exit ${run.status} ${run.error ? run.error.message : ''}\n${out}`);
    const why = /(?:AssertionError[^:]*|FAILED): ([^\n]*)/.exec(out)?.[1] ?? '(no assertion)';
    const red = run.status !== 0 && plant.expect.test(why);
    if (!red) failed += 1;
    console.log(`${red ? 'red ' : 'MISS'}  ${plant.name}: ${why.slice(0, 240)}`);
  }
} finally {
  fs.writeFileSync(CSS, original);
}
console.log(failed === 0 ? 'red-strip: every plant turned the drive red on its own assert' : `red-strip: ${failed} plant(s) did not`);
process.exit(failed === 0 ? 0 : 1);
