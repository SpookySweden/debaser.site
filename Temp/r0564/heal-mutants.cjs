// R1205-22: check-playlist-heal.cjs green, then red under each planted bug. One call (heavy-steps card rule 1).
//   node Temp/r0564/heal-mutants.cjs
const { execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..', '..');
const OUT = join(ROOT, 'Temp', 'out-playlist-heal', 'lib', 'playlists');
const CHECK = join(ROOT, 'scripts', 'check-playlist-heal.cjs');
const tsc = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

// tsc writes its output even when a file it pulls in (outside this work) reports an error with these options.
try {
  execFileSync(process.execPath, [tsc,'app/lib/playlists/alive.ts', 'app/lib/playlists/match-route.ts', 'app/lib/playlists/import-draft.ts', '--outDir', 'Temp/out-playlist-heal', '--rootDir', 'app', '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2022,dom', '--skipLibCheck', '--esModuleInterop', '--moduleResolution', 'node', '--resolveJsonModule'], { cwd: ROOT, stdio: 'inherit' });
} catch {
  console.log('(tsc reported errors; its output is used as written)');
}

function run() {
  try {
    return { green: true, said: execFileSync(process.execPath, [CHECK], { cwd: ROOT, encoding: 'utf8' }).trim() };
  } catch (failure) {
    return { green: false, said: String(failure.stdout ?? '').trim().split('\n').pop() };
  }
}

const MUTANTS = [
  { name: 'unknown-is-gone', file: join(OUT, 'alive.js'), from: "? 'gone' : 'unknown'", to: "? 'gone' : 'gone'" },
  { name: 'redirect-anywhere', file: join(OUT, 'alive.js'), from: "accept: 'application/json'", to: "accept: 'application/json', redirectHosts: /./" },
  { name: 'gone-offered-again', file: join(OUT, 'import-draft.js'), from: '!gone.has(m.id)', to: 'true' },
  { name: 'gone-not-dropped', file: join(OUT, 'import-draft.js'), from: 'const matches = one.matches.filter((m) => !set.has(m.id));', to: 'const matches = one.matches;' },
  { name: 'check-without-press', file: join(ROOT, 'app', 'components', 'ProfilePlaylists.tsx'), from: '  const checking = found !== null && found.answer === null;', to: '  const checking = found !== null && found.answer === null;\n  useEffect(() => { void askAlive(ids, userId); });' },
  { name: 'window-drops-gone', file: join(ROOT, 'app', 'components', 'PlaylistImportWindow.tsx'), from: 'setDraft(draftFromPlaylist(reopening, gone));\n  }', to: 'setDraft(draftFromPlaylist(reopening));\n  }' },
];

let bad = 0;
const first = run();
console.log(`${first.green ? 'GREEN' : 'RED  '} as built: ${first.said}`);
if (!first.green) bad += 1;
for (const mutant of MUTANTS) {
  const before = readFileSync(mutant.file, 'utf8');
  const from = before.includes(mutant.from) ? mutant.from : mutant.from.replace(/\n/g, '\r\n');
  if (!before.includes(from)) {
    console.log(`MISSING ${mutant.name}: the text to plant on is not in ${mutant.file}`);
    bad += 1;
    continue;
  }
  writeFileSync(mutant.file, before.replace(from, mutant.to));
  try {
    const result = run();
    console.log(`${result.green ? 'GREEN (BAD)' : 'RED  '} ${mutant.name}: ${result.said}`);
    if (result.green) bad += 1;
  } finally {
    writeFileSync(mutant.file, before);
  }
}
const last = run();
console.log(`${last.green ? 'GREEN' : 'RED  '} restored: ${last.said}`);
if (!last.green) bad += 1;
console.log(bad === 0 ? 'ALL AS EXPECTED' : `${bad} NOT AS EXPECTED`);
process.exit(bad === 0 ? 0 : 1);
