/* Does the hook-up hold together? Lays its edits over this copy's files, asks the compiler, and puts the files back. On a worker's copy or GitHub's, never SERVER's. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { HOOK } = require('./hook.cjs');
if (os.hostname().toUpperCase() === 'SERVER') { console.log('not on SERVER'); process.exit(2); }
const root = path.join(__dirname, '..', '..');
const was = new Map();
let code = 1;
try {
  for (const [where, ...edits] of HOOK) {
    const file = path.join(root, 'app', 'lib', 'backdrops', where);
    const before = fs.readFileSync(file, 'utf8');
    if (!was.has(file)) was.set(file, before);
    let text = before.replace(/\r\n/g, '\n');
    for (let k = 0; k < edits.length; k += 2) { if (text.split(edits[k]).length !== 2) throw new Error(`${where}: ${edits[k].slice(0, 100)}`); text = text.replace(edits[k], () => edits[k + 1]); }
    fs.writeFileSync(file, text);
  }
  const run = spawnSync(process.execPath, [path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '-p', root], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const said = (run.stdout || '').split('\n').filter((l) => /backdrops/.test(l));
  console.log(said.slice(0, 30).join('\n') || 'the hook-up compiles: no error in the backdrops');
  code = said.length ? 1 : 0;
} finally { for (const [file, text] of was) fs.writeFileSync(file, text); }
process.exitCode = code;
