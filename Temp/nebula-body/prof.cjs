/* NEBULA BODY: where the time goes in a roll through a cloud, function by function (shares, not a verdict on speed: any machine). node Temp/nebula-body/prof.cjs [one=new] [size=480x270] */
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nb-prof-'));
const r = spawnSync(process.execPath, ['--cpu-prof', `--cpu-prof-dir=${dir}`, path.join(__dirname, 'roll.cjs'), `one=${opt.one ?? 'new'}`, `size=${opt.size ?? '480x270'}`], { encoding: 'utf8', timeout: 200000 });
console.log(r.stdout.trim().split('\n').pop().slice(0, 900), r.stderr.split('\n').filter((l) => /rror/.test(l)).slice(0, 3).join(' '));
for (const f of fs.readdirSync(dir)) {
  const p = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), self = new Map(), at = new Map(p.nodes.map((n) => [n.id, n]));
  let all = 0;
  p.samples.forEach((id, k) => { const n = at.get(id), d = p.timeDeltas[k] / 1000, name = `${n.callFrame.functionName || '(nameless)'} ${path.basename(n.callFrame.url)}:${n.callFrame.lineNumber + 1}`; if (/^\((idle|program|root)/.test(name)) return; all += d; self.set(name, (self.get(name) ?? 0) + d); });
  console.log(`\n${f}: ${all.toFixed(0)} ms at work`);
  [...self].sort((a, b) => b[1] - a[1]).slice(0, 26).forEach(([n, ms]) => console.log(`${(100 * ms / all).toFixed(1).padStart(5)}%  ${ms.toFixed(0).padStart(6)} ms  ${n}`));
}
