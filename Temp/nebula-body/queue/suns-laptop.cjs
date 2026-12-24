// SUNS on the laptop, alone: its five runs in turns, `rounds` times; only the DREW line of each (a picture's drawing; the helper's work is not in it). The raw films go to a folder of the system's and away again.
//   node Temp/SUNS-LIVES/laptop.cjs [rounds]
const { spawnSync } = require('node:child_process'); const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const RUNS = [['playring', '1', '4'], ['playring', '1', '4', 'mine'], ['playblast', '1', '4'], ['playblast', '1', '4', 'mine'], ['blast', '8', '14']];
console.log(os.cpus()[0].model.trim());
for (let r = 0; r < Number(process.argv[2] ?? 3); r += 1) for (const [what, part, parts, hand] of r % 2 ? [...RUNS].reverse() : RUNS) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'suns-')), env = { ...process.env }; delete env.HAND; if (hand) env.HAND = hand;
  const p = spawnSync(process.execPath, [path.join(__dirname, 'film.cjs'), out, what, 'film', part, parts], { encoding: 'utf8', env, maxBuffer: 1 << 28 });
  console.log(`ROUND ${r + 1} part ${part} of ${parts}: ${p.stdout.split('\n').find((l) => l.startsWith('DREW')) ?? `NOTHING SAID: ${p.stderr.slice(-300)}`}   free memory ${(os.freemem() / 1e9).toFixed(1)} GB`);
  fs.rmSync(out, { recursive: true, force: true });
}
