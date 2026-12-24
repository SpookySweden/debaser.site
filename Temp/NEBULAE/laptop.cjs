/*
 * NEBULAE's timings, on Luke's laptop (THE FLOOR), never on SERVER: sends this tree's app/lib and Temp/NEBULAE there, takes the worker's slot
 * alone (its own rules: plugged in, nothing else running), runs one script of ours, brings its words back, deletes the lot.
 *   node Temp/NEBULAE/laptop.cjs [--old <commit>] [--host laptop] -- <script in Temp/NEBULAE> [args]     OLD in the args: the folder that commit's app/lib is in; what it writes to `out` comes back to Temp/shots/neb
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawn, spawnSync, execFileSync } = require('node:child_process');
const argv = process.argv.slice(2);
if (argv[0] === '--here') {
  // On the laptop. The line to SERVER is watched: when it goes, so does this.
  const [, dir, home, ...run] = argv;
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  let child = null;
  process.stdin.on('end', () => { try { child?.kill(); } catch { /* gone */ } process.exit(4); }).resume();
  (async () => {
    const SPEED = /speed|laying|beside|where|cost/.test(run[0]);
    const rules = path.join(home, 'worker-slots.cjs');
    let taken, slots;
    for (let n = 0; n < 150; n += 1) { delete require.cache[require.resolve(rules)]; slots = require(rules); taken = slots.takeSlot({ kind: SPEED ? 'speed' : 'check', group: 'NEBULAE', alone: SPEED, resources: ['here:nebulae'], needGB: 1 }, { id: path.basename(dir) }); if (taken.slot) break; console.log(`waiting for the machine (${taken.why})`); await new Promise((r) => setTimeout(r, 30_000)); }
    if (!taken.slot) { console.log('NOT MEASURED: never free'); process.exit(3); }
    console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads`);
    child = spawn(process.execPath, run.map((a) => a.replace('OLD', path.join(dir, 'old'))), { cwd: dir, stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('close', (code) => { slots.releaseSlot(taken.slot); process.exit(code ?? 1); });
  })();
} else {
  const root = path.join(__dirname, '..', '..');
  const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv.splice(i, 2)[1]; };
  const old = opt('--old', null), host = opt('--host', 'laptop'), HOME = host === 'laptop' ? 'C:\\debaser-worker' : 'G:\\debaser-worker';
  const run = argv.slice(argv.indexOf('--') + 1);
  const id = `nebulae-${Date.now().toString(36)}`, dir = `${HOME}\\neb\\${id}`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'neb-'));
  const tar = path.join(tmp, 'new.tar');
  execFileSync('C:\\Windows\\System32\\tar.exe', ['-cf', tar, 'app/lib', 'Temp/NEBULAE', 'Temp/NEBULA-LOOK', 'Temp/SPLIT-OMEGA', 'Temp/NIGHT-SKY', 'Temp/omega-sim.cjs', 'Temp/check-omega-nebulae.cjs', 'Temp/check-omega-nebula-live.cjs', 'Temp/check-omega-never-darker.cjs'], { cwd: root });
  if (old) execFileSync('git', ['-C', root, 'archive', '-o', path.join(tmp, 'old.tar'), old, 'app/lib']);
  const ssh = (cmd) => spawnSync('ssh', ['-o', 'BatchMode=yes', host, cmd], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
  if (ssh(`mkdir "${dir}\\old"`).status !== 0) { console.log(`NOT MEASURED: ${host} does not answer`); process.exit(3); }
  const to = `${host}:/${dir.replace(/\\/g, '/')}`;
  for (const f of old ? ['new.tar', 'old.tar'] : ['new.tar']) if (spawnSync('scp', ['-q', path.join(tmp, f), `${to}/${f}`], { timeout: 180000, windowsHide: true }).status !== 0) throw new Error('could not send ' + f);
  fs.rmSync(tmp, { recursive: true, force: true });
  const cmd = `(for /d %d in (${HOME}\\lane\\*) do @if exist %d\\node_modules\\typescript\\package.json set "NODE_PATH=%d\\node_modules") & cd /d "${dir}" & tar -xf new.tar & ${old ? 'tar -xf old.tar -C old & ' : ''}cmd /v:on /c node Temp\\NEBULAE\\laptop.cjs --here "${dir}" ${HOME} Temp\\NEBULAE\\${run.join(' ')}`;
  const child = spawn('ssh', ['-o', 'BatchMode=yes', host, cmd], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
  const limit = setTimeout(() => child.kill(), 110 * 60_000);
  child.on('close', (code) => { clearTimeout(limit); if (run.some((a) => a.startsWith('out'))) { fs.mkdirSync(path.join(root, 'Temp/shots/neb'), { recursive: true }); spawnSync('scp', ['-q', `${to}/out/*`, path.join(root, 'Temp/shots/neb')], { timeout: 180000, windowsHide: true }); } ssh(`rmdir /s /q "${dir}" & rmdir "${HOME}\\neb" 2>nul`); process.exit(code ?? 1); });
}
