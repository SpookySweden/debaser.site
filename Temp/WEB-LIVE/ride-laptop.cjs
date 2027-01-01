/* THE APPROACH's own page, built at GitHub (page-made.sh), on his laptop's own card. From SERVER:
 *   node Temp/WEB-LIVE/ride-laptop.cjs <next.tgz> <pictures' folder> [what ride.cjs takes]
 * --window "<rides>||<rides>": in a window on the desktop there, by one Windows task in the logged-in session, all rides after one another, at most
 *   6 minutes, then the task and the window are gone (a list before and after says so). ONLY WITH THE OWNER'S YES: --yes "<when he said it>".
 * Needs the cloth there (fly.cjs leaves it in speed\web-approach-cloth). Takes the worker's slot alone, stops only what it started, takes its own folder away. */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawn, spawnSync } = require('node:child_process');
const HOST = 'laptop', LAPTOP = 'C:\\debaser-worker', argv = process.argv.slice(2);
async function there(dir, rest) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  const rules = path.join(LAPTOP, 'worker-slots.cjs'); const t0 = Date.now(); let taken = null, site = null, ride = null, ended = false; const link = path.join(dir, 'node_modules');
  const kill = (c) => { if (c && c.exitCode === null) spawnSync('taskkill', ['/PID', String(c.pid), '/T', '/F'], { stdio: 'ignore' }); };
  const end = (code) => { if (ended) return; ended = true; if (rest[0] === '--window') away(dir, 3391); kill(ride); kill(site); try { fs.rmdirSync(link); } catch { /* only the link */ } if (taken?.slot) require(rules).releaseSlot(taken.slot); process.exit(code); };
  process.stdin.on('end', () => end(4)); process.stdin.on('error', () => end(4)); process.stdin.resume();
  for (;;) { delete require.cache[require.resolve(rules)]; taken = require(rules).takeSlot({ kind: 'speed', group: 'WEB-APPROACH', alone: true, resources: ['here:omega-fast'], needGB: 2 }, { id: path.basename(dir) }); if (taken.slot) break; console.log(`waiting for the laptop (${taken.why})`); if (Date.now() - t0 > 60 * 60000) { console.log('NOT MEASURED: not free for an hour'); end(3); } await new Promise((r) => setTimeout(r, 30000)); }
  console.log(`its turn after ${Math.round((Date.now() - t0) / 1000)} s`); setTimeout(() => { console.log('(stopped at 12 minutes: the laptop is shared)'); end(4); }, 12 * 60000).unref();
  /* (Chosen only now: while it waited, another lane may have cleared its folder.) */ const whole = (p) => ['next/dist/bin/next', 'playwright-core/package.json', 'react/package.json'].every((f) => fs.existsSync(path.join(p, f))); const packages = fs.readdirSync(path.join(LAPTOP, 'lane')).filter((l) => !l.startsWith('.')).map((l) => path.join(LAPTOP, 'lane', l, 'node_modules')).find(whole); if (!packages) { console.log('NOT MEASURED: no lane there has all packages'); end(3); } process.env.NODE_PATH = packages; fs.symlinkSync(packages, link, 'junction'); const port = 3391;
  site = spawn(process.execPath, [path.join(packages, 'next/dist/bin/next'), 'start', '-p', String(port)], { cwd: dir, env: { ...process.env, OMEGA_CLOTH_DIR: `${LAPTOP}\\speed\\web-approach-cloths` }, stdio: ['ignore', fs.openSync(path.join(dir, 'site.log'), 'w'), fs.openSync(path.join(dir, 'site.err'), 'w')], windowsHide: true });
  let up = false; for (let n = 0; n < 60 && !up; n += 1) { try { up = (await fetch(`http://localhost:${port}/omega/approach`)).ok; } catch { /* not yet */ } if (!up) await new Promise((r) => setTimeout(r, 1000)); }
  if (!up) { console.log('the site never answered:', fs.readFileSync(path.join(dir, 'site.log'), 'utf8').slice(-1500), fs.readFileSync(path.join(dir, 'site.err'), 'utf8').slice(-1500)); end(2); }
  if (rest[0] === '--window') return window_(dir, port, packages, Buffer.from(rest[1], 'base64').toString(), end);
  ride = spawn(process.execPath, [path.join(dir, 'Temp/WEB-LIVE/ride.cjs'), '--base', `http://localhost:${port}`, ...rest], { cwd: dir, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true }); ride.on('close', (code) => end(code ?? 1));
}
const TASK = 'web-approach-ride'; const say = (...a) => spawnSync(a[0], a.slice(1), { encoding: 'utf8', windowsHide: true }).stdout ?? '';
const list = () => `tasks of ours: ${say('schtasks', '/query', '/fo', 'csv', '/nh').split('\n').filter((l) => l.includes(TASK)).length}; Edge programs: ${say('tasklist', '/fo', 'csv', '/nh', '/fi', 'IMAGENAME eq msedge.exe').split('\n').filter((l) => l.includes('msedge')).length}`;
/** Whatever is left of the window's ride: its task, and its own programs by number. */
function away(dir, port) {
  fs.writeFileSync(path.join(dir, 'stop'), ''); say('schtasks', '/End', '/TN', TASK);
  for (const l of say('powershell', '-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*ride.cjs --window --base http://localhost:${port}*' } | ForEach-Object { $_.ProcessId }`).split(/\s+/).filter(Boolean)) say('taskkill', '/PID', l, '/T', '/F');
  say('schtasks', '/Delete', '/F', '/TN', TASK);
}
async function window_(dir, port, packages, rides, end) {
  const log = path.join(dir, 'ride.log'), over = path.join(dir, 'over'); const t0 = Date.now(); let read = 0; const tell = () => { if (!fs.existsSync(log)) return; const text = fs.readFileSync(log, 'utf8'); process.stdout.write(text.slice(read)); read = text.length; };
  console.log(`BEFORE: ${list()}`);
  fs.writeFileSync(path.join(dir, 'ride.cmd'), `@echo off\r\ncd /d "${dir}"\r\nset "NODE_PATH=${packages}"\r\n${rides.split('||').map((r) => `if not exist stop "${process.execPath}" Temp\\WEB-LIVE\\ride.cjs --window --base http://localhost:${port} ${r.trim()} >> ride.log 2>&1\r\n`).join('')}echo over > over\r\n`);
  fs.writeFileSync(path.join(dir, 'ride.vbs'), `CreateObject("WScript.Shell").Run "cmd /c ""${path.join(dir, 'ride.cmd')}""", 0, True\r\n`);
  const made = spawnSync('schtasks', ['/Create', '/F', '/TN', TASK, '/SC', 'ONCE', '/ST', '00:00', '/IT', '/TR', `wscript.exe //B "${path.join(dir, 'ride.vbs')}"`], { encoding: 'utf8', windowsHide: true }); if (made.status !== 0) { console.log('no task:', made.stderr); end(2); }
  say('schtasks', '/Run', '/TN', TASK);
  while (!fs.existsSync(over) && Date.now() - t0 < 5.8 * 60000) { await new Promise((r) => setTimeout(r, 1000)); tell(); }
  if (!fs.existsSync(over)) console.log('(stopped at 6 minutes)');
  tell(); away(dir, port); await new Promise((r) => setTimeout(r, 2000)); console.log(`AFTER: ${list()}`); end(0);
}
function send([made, out, ...rest]) {
  if (rest[0] === '--window') { const yes = rest.indexOf('--yes'); if (yes < 0 || !rest[yes + 1]) { console.log('NOT BEGUN: a window on his desktop needs his own yes (--yes "<when he said it>")'); return; } console.log(`his yes: ${rest[yes + 1]}`); rest.splice(yes, 2); rest = ['--window', Buffer.from(rest.slice(1).join(' ')).toString('base64')]; }
  if (fs.existsSync('I:/DEBASER/sessions/MATCH-ON')) { console.log('MATCH-ON: not now'); return; }
  const dir = `${LAPTOP}\\speed\\web-approach-${Date.now().toString(36)}`; const ssh = (cmd) => spawnSync('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { encoding: 'utf8', windowsHide: true, timeout: 120000 }); const SCP = 'C:\\Windows\\System32\\OpenSSH\\scp.exe'; const to = `${HOST}:/${dir.replace(/\\/g, '/')}`;
  if (ssh(`mkdir "${dir}\\Temp\\WEB-LIVE" & if not exist "${LAPTOP}\\speed\\web-approach-cloths\\90-1" (mkdir "${LAPTOP}\\speed\\web-approach-cloths" & mklink /J "${LAPTOP}\\speed\\web-approach-cloths\\90-1" "${LAPTOP}\\speed\\web-approach-cloth")`).status !== 0) { console.log('NOT MEASURED: the laptop does not answer'); return; }
  spawnSync(SCP, ['-q', made, `${to}/next.tgz`], { windowsHide: true, timeout: 300000 }); spawnSync(SCP, ['-q', path.join(__dirname, 'ride.cjs'), path.join(__dirname, 'ride-hand.cjs'), __filename, `${to}/Temp/WEB-LIVE/`], { windowsHide: true, timeout: 60000 });
  const cmd = `cd /d "${dir}" & tar -xf next.tgz & del next.tgz & (for /d %d in (${LAPTOP}\\lane\\*) do @if exist %d\\node_modules\\playwright-core\\package.json if exist %d\\node_modules\\next\\package.json set "NODE_PATH=%d\\node_modules") & cmd /v:on /c node Temp\\WEB-LIVE\\ride-laptop.cjs --there "${dir}" ${rest.join(' ')}`;
  const c = spawn('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
  c.on('close', (code) => { fs.mkdirSync(out, { recursive: true }); spawnSync(SCP, ['-q', '-r', `${to}/Temp/shots/.`, out], { windowsHide: true }); ssh(`if exist "${dir}\\node_modules" rmdir "${dir}\\node_modules"`); ssh(`if not exist "${dir}\\node_modules" rmdir /s /q "${dir}"`); console.log(`left there: ${ssh(`dir /b "${LAPTOP}\\speed"`).stdout.trim().split(/\s+/).join(', ')}`); process.exitCode = code ?? 1; });
}
if (argv[0] === '--there') there(argv[1], argv.slice(2)).catch((e) => { console.log('NOT MEASURED:', e.message); process.exit(2); }); else send(argv);
