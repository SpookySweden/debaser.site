/* THE VALLEY's ride on the laptop, with a page built at GitHub (made-valley.sh): after `Temp/one-in-hand/laptop.cjs`, and as that one: the worker's own slot, alone; no window; stops only what it started; takes its own folder away.
 *   node Temp/living/laptop-valley.cjs <next.tgz> <the packed land's folder> [what drive-valley.cjs takes]       (from SERVER) */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process');
const HOST = 'laptop', LAPTOP = 'C:\\debaser-worker', argv = process.argv.slice(2), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function there(dir, rest) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  const rules = path.join(LAPTOP, 'worker-slots.cjs'), link = path.join(dir, 'node_modules'), t0 = Date.now(); let taken = null, site = null, ride = null, ended = false;
  const kill = (c) => { if (c && c.exitCode === null) spawnSync('taskkill', ['/PID', String(c.pid), '/T', '/F'], { stdio: 'ignore' }); };
  const end = (code) => { if (ended) return; ended = true; kill(ride); kill(site); try { fs.rmdirSync(link); } catch { /* (only the link) */ } if (taken?.slot) require(rules).releaseSlot(taken.slot); process.exit(code); };
  // (The line to SERVER gone: nobody waits for it any more.)
  process.stdin.on('end', () => end(4)); process.stdin.on('error', () => end(4)); process.stdin.resume();
  for (;;) { delete require.cache[require.resolve(rules)]; taken = require(rules).takeSlot({ kind: 'speed', group: 'VALLEY-RIDE', alone: true, resources: ['here:omega-fast'], needGB: 2 }, { id: path.basename(dir) }); if (taken.slot) break; console.log(`waiting for the laptop (${taken.why})`); if (Date.now() - t0 > 60 * 60000) { console.log('NOT MEASURED: not free for an hour'); end(3); } await sleep(30000); }
  console.log(`its turn after ${Math.round((Date.now() - t0) / 1000)} s`); setTimeout(() => { console.log('(stopped at 14 minutes: the laptop is shared)'); end(4); }, 14 * 60000).unref();
  const whole = (p) => ['next/dist/bin/next', 'playwright-core/package.json', 'react/package.json'].every((f) => fs.existsSync(path.join(p, f)));
  const packages = fs.readdirSync(path.join(LAPTOP, 'lane')).filter((l) => !l.startsWith('.')).map((l) => path.join(LAPTOP, 'lane', l, 'node_modules')).find(whole); if (!packages) { console.log('NOT MEASURED: no lane there has all packages'); return end(3); }
  process.env.NODE_PATH = packages; fs.symlinkSync(packages, link, 'junction'); const port = 3394, env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', OMEGA_LAND_DIR: path.join(dir, 'lands') };
  site = spawn(process.execPath, [path.join(packages, 'next/dist/bin/next'), 'start', '-p', String(port)], { cwd: dir, env, stdio: ['ignore', fs.openSync(path.join(dir, 'site.log'), 'w'), fs.openSync(path.join(dir, 'site.err'), 'w')], windowsHide: true });
  let up = false; for (let n = 0; n < 60 && !up; n += 1) { try { up = (await fetch(`http://localhost:${port}/forum`)).ok; } catch { /* not yet */ } if (!up) await sleep(1000); }
  if (!up) { console.log('NOT MEASURED: the site never answered:', fs.readFileSync(path.join(dir, 'site.log'), 'utf8').slice(-1200), fs.readFileSync(path.join(dir, 'site.err'), 'utf8').slice(-1200)); return end(2); }
  // (What everybody else on this computer takes, before we begin: in cores, over ten seconds, by the name of the program alone.)
  const look = spawnSync('powershell', ['-NoProfile', '-Command', `$a=@{}; Get-Process | ForEach-Object { $a[$_.Id]=$_.CPU }; Start-Sleep 10; $s=@{}; Get-Process | ForEach-Object { if ($a.ContainsKey($_.Id) -and $_.Id -ne $PID) { $s[$_.ProcessName] += ($_.CPU - $a[$_.Id])/10 } }; ($s.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 4 | ForEach-Object { '{0} {1:N2}' -f $_.Key,$_.Value }) -join ', '; 'sum {0:N2}' -f (($s.Values | Measure-Object -Sum).Sum)`], { encoding: 'utf8', windowsHide: true });
  console.log(`OTHERS before it, in cores: ${look.stdout.trim().split(/\r?\n/).join('; ')}`);
  ride = spawn(process.execPath, [path.join(dir, 'Temp/living/drive-valley.cjs'), '--base', `http://localhost:${port}`, '--gpu', '--shots', path.join(dir, 'shots'), ...rest], { cwd: dir, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true }); ride.on('close', (code) => end(code ?? 1));
}
function send([made, land, ...rest]) {
  const files = land && fs.existsSync(land) ? fs.readdirSync(land).filter((n) => n.endsWith('.bin')).map((n) => path.join(land, n)) : []; if (!made || !fs.existsSync(made) || files.length < 10) { console.log('NOT BEGUN: no built page (next.tgz), or no packed land'); process.exitCode = 2; return; }
  const dir = `${LAPTOP}\\speed\\valley-${Date.now().toString(36)}`, to = `${HOST}:/${dir.replace(/\\/g, '/')}`, SCP = 'C:\\Windows\\System32\\OpenSSH\\scp.exe', root = path.join(__dirname, '../..');
  const ssh = (cmd) => spawnSync('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { encoding: 'utf8', windowsHide: true, timeout: 120000 }), copy = (from, at) => spawnSync(SCP, ['-q', ...from, `${to}/${at}`], { windowsHide: true, timeout: 300000 }).status === 0;
  if (ssh(`mkdir "${dir}\\scripts" & mkdir "${dir}\\Temp\\living" & mkdir "${dir}\\lands\\${path.basename(land)}"`).status !== 0) { console.log('NOT MEASURED: the laptop does not answer'); process.exitCode = 2; return; }
  const sent = copy([made], 'next.tgz') && copy([path.join(root, 'scripts/browser.cjs')], 'scripts/') && copy([__filename, path.join(__dirname, 'drive-valley.cjs')], 'Temp/living/') && copy(files, `lands/${path.basename(land)}/`);
  const away = () => { ssh(`if exist "${dir}\\node_modules" rmdir "${dir}\\node_modules"`); ssh(`if not exist "${dir}\\node_modules" rmdir /s /q "${dir}"`); console.log(`left there: ${ssh(`dir /b "${LAPTOP}\\speed"`).stdout.trim().split(/\s+/).join(', ') || 'nothing'}`); };
  if (!sent) { console.log('NOT MEASURED: the page did not get there'); away(); process.exitCode = 2; return; }
  const c = spawn('ssh', ['-o', 'BatchMode=yes', HOST, `cd /d "${dir}" & tar -xf next.tgz & del next.tgz & node Temp\\living\\laptop-valley.cjs --there "${dir}" ${rest.join(' ')}`], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
  c.on('close', (code) => { const home = path.join(__dirname, 'out', `laptop-${Date.now().toString(36)}`); fs.mkdirSync(home, { recursive: true }); spawnSync(SCP, ['-q', '-r', `${to}/shots`, home], { windowsHide: true, timeout: 300000 }); console.log('pictures:', home); away(); process.exitCode = code ?? 1; });
}
if (argv[0] === '--there') there(argv[1], argv.slice(2)).catch((e) => { console.log('NOT MEASURED:', e.message); process.exit(2); });
else { // (A pause before each: whoever else waits for the laptop looks every half minute.)
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40000); send(argv); }
