// For a timing copy: every start of ffmpeg in these files becomes an error that says so (the timing never films).   node noffmpeg.cjs <in> <out>
const fs = require('fs');
const [, , from, to] = process.argv;
let s = fs.readFileSync(from, 'utf8').replace(/\r\n/g, '\n');
let n = 0;
s = s.replace(/\b(?:cp\.|child_process\.)?(spawnSync|spawn|execFileSync|execFile)\(\s*(['"`])ffmpeg\2/g, () => { n += 1; return "((...a) => { throw new Error('no film in a timing copy'); })('film'"; });
if (n === 0) throw new Error(`${from}: no start of it found`);
fs.writeFileSync(to, s);
console.log(`${from}: ${n} replaced; left over: ${(s.match(/ffmpeg/g) ?? []).length} mentions`);
