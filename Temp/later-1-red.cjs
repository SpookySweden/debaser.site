// Red-first for WATCH LATER's pure parts and the QUEUE source (one call): each planted bug must make its check FAIL; the file is restored after each.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const plants = [
  { why: 'nine tenths becomes a half', file: 'app/lib/watch-later/later.ts', from: 'export const WATCHED_FRACTION = 0.9;', to: 'export const WATCHED_FRACTION = 0.5;', run: 'Temp/later-1-run-check.cjs' },
  { why: 'DONE would overwrite the first date (the account update loses its done_at-is-null guard)', file: 'app/lib/watch-later/repository.ts', from: ".eq('address', address).is('removed_at', null).is('done_at', null);", to: ".eq('address', address).is('removed_at', null);", run: 'Temp/later-1-run-check.cjs' },
  { why: 'a DONE line stays in the to-watch list', file: 'app/lib/watch-later/later.ts', from: 'export const toWatch = (things: readonly LaterThing[]): LaterThing[] => things.filter((thing) => thing.doneAt === null);', to: 'export const toWatch = (things: readonly LaterThing[]): LaterThing[] => [...things];', run: 'Temp/later-1-run-check.cjs' },
  { why: 'QUEUE ALL stops asking whether your room is open to others', file: 'app/lib/watch-later/play-all-actions.ts', from: "await addToMyQueue({ title, link }, userId, { ownOnly: true, checked: true });", to: "await addToMyQueue({ title, link }, userId, { checked: true });", run: 'Temp/later-1-run-check.cjs' },
  { why: 'the QUEUE source lists DONE lines too', file: 'app/lib/watch/blank-screen.ts', from: 'const kept = toWatch(things).filter(', to: 'const kept = [...things].filter(', run: 'Temp/later-1-run-qf.cjs' },
  { why: "WATCH LATER's word is dropped from the bar when another filter is pressed", file: 'app/lib/watch/blank-screen.ts', from: "const own = pressedOwn ?? (key !== 'in' ? ownSaid(bar) : null);", to: "const own = pressedOwn;", run: 'Temp/later-1-run-qf.cjs' },
  { why: 'a live video counts as nine tenths at its edge', file: 'app/lib/watch-later/finished.ts', from: 'return below && !live;', to: 'return true;', run: 'Temp/later-1-run-check.cjs' },
  { why: 'PLAY ALL goes on queueing after playing asked first', file: 'app/lib/watch-later/play-all-actions.ts', from: "  if (started === 'ask') return ASKED_FIRST;\n", to: '', run: 'Temp/later-1-run-check.cjs' },
  { why: 'PUT BACK leaves a DONE line to watch again on the screen', file: 'app/components/WatchLaterShelf.tsx', from: 'if (taken.doneAt !== null && !(await markDone(me, taken.address, taken.doneAt))) setFault(', to: 'if (false as boolean) setFault(', run: 'Temp/later-1-run-check.cjs' },
];
let bad = 0;
for (const plant of plants) {
  const file = path.join(root, plant.file);
  const original = fs.readFileSync(file, 'utf8');
  if (!original.includes(plant.from)) { console.log(`CANNOT PLANT: ${plant.why}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(plant.from, () => plant.to));
  let status;
  try {
    status = spawnSync(process.execPath, [path.join(root, plant.run)], { cwd: root, encoding: 'utf8' }).status;
  } finally {
    fs.writeFileSync(file, original);
  }
  const caught = status !== 0;
  if (!caught) bad += 1;
  console.log(`${caught ? 'RED (caught)' : 'NOT CAUGHT'}: ${plant.why}`);
}
const clean = [...new Set(plants.map((plant) => plant.run))].map((run) => spawnSync(process.execPath, [path.join(root, run)], { cwd: root, encoding: 'utf8' }).status);
console.log(`restored: the checks pass again: ${clean.every((status) => status === 0)}`);
process.exit(bad === 0 && clean.every((status) => status === 0) ? 0 : 1);
