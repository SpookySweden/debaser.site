/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * Inside a place of THE DISC, old against new on ONE computer: the files named are laid as they were at OLD, the drive is run, and they are put
 * back whatever happens.
 *   node Temp/disc-inside/old-new.cjs <OLD commit> speed    the way in and back, NEW, OLD, NEW again, on a built site
 *   node Temp/disc-inside/old-new.cjs <OLD commit> red      the claims of `inside`, `back` and `scroll` against OLD: they must fail
 *   node Temp/disc-inside/old-new.cjs <OLD commit> first    the first screen, 25 openings of each
 *   node Temp/disc-inside/old-new.cjs <any commit> plant  the rule that a page must have lain still is taken out: `scroll` must fail
 */
const { spawnSync, execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..', '..');
const [old, what] = process.argv.slice(2);
const FILES = ['app/components/disc/DiscPage.tsx', 'app/components/disc/DiscShell.tsx', 'app/lib/disc/engine.ts', 'app/lib/disc/geometry.ts', 'app/lib/disc/route.ts', 'app/m/disc/disc.css'];
const now = new Map(FILES.map((file) => [file, readFileSync(join(ROOT, file))]));
const before = new Map(FILES.map((file) => [file, execFileSync('git', ['show', `${old}:${file}`], { cwd: ROOT, maxBuffer: 1 << 26 })]));
const lay = (set) => { for (const [file, words] of set) writeFileSync(join(ROOT, file), words); };
const drive = (...given) => {
  const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-disc-inside.cjs', ...given], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  return { bad: run.status !== 0, said: `${run.stdout ?? ''}${run.stderr ?? ''}`.split('\n') };
};

let wrong = 0;
try {
  if (what === 'speed') {
    for (const [name, set] of [['NEW', now], ['OLD', before], ['NEW again', now]]) {
      lay(set);
      const { said } = drive('--part', 'speed', '--gpu', '--built');
      const lines = said.filter((line) => /^(BACK|IN|PULLED|FAIL)/.test(line));
      console.log(`=== ${name}\n${lines.join('\n')}`);
      if (lines.length < 2) { wrong += 1; console.log(said.slice(-25).join('\n')); }
    }
  } else if (what === 'first') {
    for (const [name, set] of [['NEW', now], ['OLD', before]]) {
      lay(set);
      const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/time-disc-default.cjs', '--built'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TIME_ROUNDS: '25', TIME_LINES: 'plain' } });
      console.log(`=== ${name}\n${`${run.stdout ?? ''}`.split('\n').filter((line) => /^(plain|FAIL)/.test(line)).join('\n')}`);
      if (run.status !== 0) wrong += 1;
    }
  } else if (what === 'plant') {
    const rule = join(ROOT, 'app/lib/disc/way-back.ts');
    const words = readFileSync(rule, 'utf8');
    const planted = words.replace('REST_MS = 320', 'REST_MS = 0').replace('FLICK = 5.5', 'FLICK = 999');
    if (planted === words) throw new Error('nothing was planted');
    try {
      writeFileSync(rule, planted);
      const { bad, said } = drive('--part', 'scroll');
      console.log(`=== scroll with the rule taken out: ${bad ? 'red, as it should be' : 'GREEN: it proves nothing'}\n${said.filter((line) => /^(PASS|FAIL)/.test(line)).join('\n')}`);
      if (!bad) wrong += 1;
    } finally {
      writeFileSync(rule, words);
    }
  } else {
    lay(before);
    for (const part of (process.argv[4] ?? 'inside,back,scroll').split(',')) {
      const { bad, said } = drive('--part', part);
      console.log(`=== ${part} against OLD: ${bad ? 'red, as it should be' : 'GREEN: it proves nothing'}\n${said.filter((line) => /^(PASS|FAIL)/.test(line)).join('\n').slice(0, 4000)}`);
      if (!bad) wrong += 1;
    }
  }
} finally {
  lay(now);
}
process.exit(wrong === 0 ? 0 : 1);
