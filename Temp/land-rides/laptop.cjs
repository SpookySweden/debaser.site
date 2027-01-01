/* eslint-disable */
// @serial: the land's ride (card.cjs) on the laptop, the floor: from SERVER, never on it. It takes the worker's own slot there, alone (plugged in, nothing else running), 15 minutes at most, opens no window, and deletes its own folder afterwards.
//   node Temp/land-rides/laptop.cjs <old commit> [what card.cjs takes]        Only while the lane is told that nobody is at it: HEAVY_LANE (the lane's folder) holds laptop-nobody.on. When that goes, or SERVER does, the ride ends.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync, execFileSync } = require('node:child_process'), HOME = 'C:\\debaser-worker', OWN = /^land-ride-[a-z0-9]+$/, argv = process.argv.slice(2);
if (argv[0] === '--here') {
  const [, dir, ...run] = argv; if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER'); if (!OWN.test(path.basename(dir))) throw new Error('not a folder of this ride');
  let child = null, slots = null, slot = null, over = false; const rules = path.join(HOME, 'worker-slots.cjs');
  const end = (code) => { if (over) return; over = true; if (child) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }); try { if (slot) slots.releaseSlot(slot); } catch {} process.chdir(HOME); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch {} process.exit(code); };
  process.stdin.on('end', () => end(4)).on('error', () => end(4)).resume();
  (async () => {
    for (let n = 0; n < 40 && slot === null; n += 1) { delete require.cache[require.resolve(rules)]; slots = require(rules); const t = slots.takeSlot({ kind: 'speed', group: 'LAND5-LAPTOP', alone: true, resources: ['here:land-ride'], needGB: 2 }, { id: path.basename(dir) }); if (t.slot) { slot = t.slot; break; } console.log(`waiting for the laptop (${t.why})`); await new Promise((r) => setTimeout(r, 30_000)); }
    if (slot === null) { console.log('NOT MEASURED: the laptop was not free for twenty minutes'); return end(3); }
    setTimeout(() => { console.log('ended at 15 minutes'); end(5); }, 15 * 60_000); console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, ${(os.freemem() / 1e9).toFixed(1)} GB free, ${new Date().toISOString().slice(11, 16)}Z`);
    child = spawn(process.execPath, ['Temp/land-rides/card.cjs', '--player', 'Temp/fly-the-land/on.js', '--was-dir', path.join(dir, 'old'), '--exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', ...run], { cwd: dir, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true }); child.on('close', (code) => { child = null; end(code ?? 1); });
  })();
} else {
  const [was, ...run] = argv, root = path.join(__dirname, '..', '..'), told = path.join(process.env.HEAVY_LANE ?? '', 'laptop-nobody.on'), nobody = () => process.env.HEAVY_LANE && fs.existsSync(told) && Date.now() - fs.statSync(told).mtimeMs < 12 * 3600e3;
  if (!was) { console.error('laptop.cjs <old commit> [what card.cjs takes]'); process.exit(2); } if (!nobody()) { console.log('NOT SENT: nobody has said that the laptop is free (laptop-nobody.on)'); process.exit(3); }
  const id = `land-ride-${Date.now().toString(36)}`, dir = `${HOME}\\${id}`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'land-ride-')), TAR = 'C:\\Windows\\System32\\tar.exe', ssh = (cmd) => spawnSync('ssh', ['-o', 'BatchMode=yes', 'laptop', cmd], { encoding: 'utf8', windowsHide: true, timeout: 90_000 });
  const clean = () => ssh(`if exist "${dir}" rmdir /s /q "${dir}"`);
  execFileSync(TAR, ['-cf', path.join(tmp, 'new.tar'), 'app/lib', 'public/land', 'Temp/land-rides/card.cjs', 'Temp/land-rides/laptop.cjs', 'Temp/fly-the-land/on.js', 'scripts/browser.cjs'], { cwd: root }); execFileSync('git', ['-C', root, 'archive', '-o', path.join(tmp, 'old.tar'), was, 'app/lib']);
  if (ssh(`mkdir "${dir}\\old"`).status !== 0) { console.log('NOT MEASURED: the laptop does not answer'); process.exit(3); }
  for (const f of ['new.tar', 'old.tar']) if (spawnSync('scp', ['-q', path.join(tmp, f), `laptop:/${dir.replace(/\\/g, '/')}/${f}`], { timeout: 300_000, windowsHide: true }).status !== 0) { clean(); throw new Error(`could not send ${f}`); } fs.rmSync(tmp, { recursive: true, force: true });
  if (!nobody()) { clean(); console.log('NOT RUN: laptop-nobody.on has gone'); process.exit(3); }
  const child = spawn('ssh', ['-o', 'BatchMode=yes', 'laptop', `(for /d %d in (${HOME}\\lane\\*) do @if exist %d\\node_modules\\playwright-core\\package.json set "NODE_PATH=%d\\node_modules") & cd /d "${dir}" & tar -xf new.tar & tar -xf old.tar -C old & cmd /v:on /c node Temp\\land-rides\\laptop.cjs --here "${dir}" ${run.join(' ')}`], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
  const watch = setInterval(() => { if (!nobody()) { console.log('laptop-nobody.on has gone: the ride ends'); child.stdin.end(); } }, 20_000), limit = setTimeout(() => child.stdin.end(), 40 * 60_000);
  child.on('close', (code) => { clearInterval(watch); clearTimeout(limit); clean(); const left = ssh(`dir /b "${HOME}" | findstr /b land-ride-`); console.log(left.stdout.trim() ? `LEFT BEHIND: ${left.stdout.trim()}` : 'nothing left behind'); process.exit(code ?? 1); });
}
