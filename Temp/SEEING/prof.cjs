// Where a frame goes: node --cpu-prof is read here. node Temp/SEEING/prof.cjs <layer> <scene>
const { spawnSync } = require('node:child_process'); const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const [layer, scene] = process.argv.slice(2); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prof-'));
spawnSync(process.execPath, ['--cpu-prof', '--cpu-prof-dir', dir, path.join(__dirname, 'time.cjs'), '--one', layer, scene, '4', '--last'], { stdio: 'ignore' });
const p = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir)[0]), 'utf8')); const byId = new Map(p.nodes.map((n) => [n.id, n])); const self = new Map(); const from = p.startTime + 0; let t = from; let all = 0; const cut = p.endTime - Number(process.env.LAST ?? 1.6e6);
p.samples.forEach((id, i) => { t += p.timeDeltas[i]; if (t < cut) return; const f = byId.get(id).callFrame; const k = f.functionName + ' ' + f.url.split('/').slice(-2).join('/') + ':' + f.lineNumber; self.set(k, (self.get(k) ?? 0) + p.timeDeltas[i]); all += p.timeDeltas[i]; });
console.log(layer, scene, [...self].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `\n  ${((100 * v) / all).toFixed(1)}% ${k}`).join(''));
