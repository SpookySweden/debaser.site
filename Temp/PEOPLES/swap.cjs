/** Edits by exact text, each once: node Temp/PEOPLES/swap.cjs edits.cjs (exports [[file, from, to], ...]) */
const fs = require('node:fs');
const path = require('node:path');
for (const [f, a, b] of require(path.resolve(process.argv[2]))) {
  const t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const n = t.split(a).length - 1;
  if (n !== 1) {
    console.error(`${n} times in ${f}: ${a.slice(0, 90)}`);
    process.exitCode = 1;
    continue;
  }
  fs.writeFileSync(f, t.replace(a, () => b));
}
