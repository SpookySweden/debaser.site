/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * No two files whose names differ only in capitals, with or without their endings: node Temp/check-file-names.cjs
 * Windows, where the site is built, takes `Sounds.tsx` and `sounds.ts` for one module; Linux, where the checks run, does not
 * (1 January 2027: green everywhere, and the site's own build failed).
 */
const { execFileSync } = require('node:child_process');

/** The pairs among these paths that Windows cannot tell apart. Pure. */
function clashes(paths) {
  const seen = new Map();
  const found = new Map();
  for (const path of paths) {
    const names = [path, ...(/\.(tsx?|[cm]?jsx?)$/.test(path) ? [path.replace(/\.[a-z]+$/, '')] : [])];
    for (const name of names) {
      const same = seen.get(name.toLowerCase());
      if (same !== undefined && same.name !== name) found.set(`${same.path} / ${path}`, true);
      else seen.set(name.toLowerCase(), { name, path });
    }
  }
  return [...found.keys()];
}

const planted = [clashes(['a/Sounds.tsx', 'a/sounds.ts']).length === 1, clashes(['a/X.css', 'a/x.css']).length === 1, clashes(['a/one.ts', 'a/one.css', 'b/One.ts']).length === 0];
if (planted.includes(false)) {
  console.error(`FAIL check-file-names: it does not see what was planted (${planted.join(', ')})`);
  process.exit(1);
}
const files = execFileSync('git', ['ls-files', '-z', 'app', 'scripts'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);
const bad = clashes(files);
for (const pair of bad) console.error(`FAIL ${pair}: Windows takes these for one; give one of them another name`);
if (bad.length > 0) process.exit(1);
console.log(`ok: ${planted.length + 1} assertions, ${files.length} files, no two names that differ only in capitals`);
