/* The planted faults of THE DEVICE's drives, in a copy that is thrown away. `guard` (drive-omega-device-inside.cjs): the page says what it holds while the sky is asked for something, as the first version did. `find` (drive-omega-device-key.cjs, claim 9): none found, and it stays there. */
const fs = require('node:fs'), file = 'app/lib/backdrops/cyclical/device-store.ts', text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const name = process.argv[2] ?? 'guard';
const [from, to] = { guard: ['    if (page.busy) return;\n    tell();', '    tell();'], find: ["if (why !== '' && !other) {", 'if (false) {'] }[name];
if (process.env.GITHUB_ACTIONS !== 'true') throw new Error("only on a computer of GitHub's");
if (text.split(from).length !== 2) throw new Error('the place is not where it was');
fs.writeFileSync(file, text.replace(from, () => to));
console.log(`planted: ${name}`);
