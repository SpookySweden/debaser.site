/* The bare points page on the laptop's own card, after `Temp/suns-live/laptop-ride.cjs`: the worker's own turn, alone; no window; stops only what it started; takes its own folder away.
 *   node Temp/WHOLE-CARD/laptop.cjs [what points.cjs takes]       (from SERVER, which only writes the page: nothing is drawn there) */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process');
const HOST = 'laptop', LAPTOP = 'C:\\debaser-worker', argv = process.argv.slice(2), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function there(dir, rest) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  const rules = path.join(LAPTOP, 'worker-slots.cjs'), t0 = Date.now(); let taken = null, ride = null, ended = false;
  const end = (code) => { if (ended) return; ended = true; if (ride && ride.exitCode === null) spawnSync('taskkill', ['/PID', String(ride.pid), '/T', '/F'], { stdio: 'ignore' }); if (taken?.slot) require(rules).releaseSlot(taken.slot); process.exit(code); };
  // (The line to SERVER gone: nobody waits for it any more.)
  process.stdin.on('end', () => end(4)); process.stdin.on('error', () => end(4)); process.stdin.resume();
  for (;;) { delete require.cache[require.resolve(rules)]; taken = require(rules).takeSlot({ kind: 'speed', group: 'WHOLE-CARD', alone: true, resources: ['here:omega-fast'], needGB: 2 }, { id: path.basename(dir) }); if (taken.slot) break; console.log(`waiting for the laptop (${taken.why})`); if (Date.now() - t0 > 60 * 60000) { console.log('NOT MEASURED: not free for an hour'); end(3); } await sleep(30000); }
  console.log(`its turn after ${Math.round((Date.now() - t0) / 1000)} s`); setTimeout(() => { console.log('(stopped at 14 minutes: the laptop is shared)'); end(4); }, 14 * 60000).unref();
  const packages = fs.readdirSync(path.join(LAPTOP, 'lane')).filter((l) => !l.startsWith('.')).map((l) => path.join(LAPTOP, 'lane', l, 'node_modules')).find((p) => fs.existsSync(path.join(p, 'playwright-core/package.json'))); if (!packages) { console.log('NOT MEASURED: no lane there has the browser driver'); return end(3); }
  ride = spawn(process.execPath, [path.join(dir, 'points.cjs'), '--page', path.join(dir, 'page.html'), ...rest], { cwd: dir, env: { ...process.env, NODE_PATH: packages }, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true }); ride.on('close', (code) => end(code ?? 1));
}
function send(rest) {
  const page = path.join(os.tmpdir(), `whole-card-${process.pid}.html`); fs.writeFileSync(page, require('./points.cjs').page());
  const dir = `${LAPTOP}\\speed\\whole-card-${Date.now().toString(36)}`, to = `${HOST}:/${dir.replace(/\\/g, '/')}`, SCP = 'C:\\Windows\\System32\\OpenSSH\\scp.exe', ssh = (cmd) => spawnSync('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { encoding: 'utf8', windowsHide: true, timeout: 120000 }), copy = (from, at) => spawnSync(SCP, ['-q', from, `${to}/${at}`], { windowsHide: true, timeout: 120000 }).status === 0;
  if (ssh(`mkdir "${dir}"`).status !== 0) { console.log('NOT MEASURED: the laptop does not answer'); process.exitCode = 2; return; }
  const sent = copy(page, 'page.html') && ['points.cjs', 'bundle.cjs', 'laptop.cjs'].every((f) => copy(path.join(__dirname, f), f)); fs.rmSync(page);
  const away = () => { ssh(`rmdir /s /q "${dir}"`); console.log(`left there: ${ssh(`dir /b "${LAPTOP}\\speed"`).stdout.trim().split(/\s+/).join(', ') || 'nothing'}`); };
  if (!sent) { console.log('NOT MEASURED: the page did not get there'); away(); process.exitCode = 2; return; }
  const c = spawn('ssh', ['-o', 'BatchMode=yes', HOST, `cd /d "${dir}" & node laptop.cjs --there "${dir}" ${rest.join(' ')}`], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
  c.on('close', (code) => { away(); process.exitCode = code ?? 1; });
}
if (argv[0] === '--there') there(argv[1], argv.slice(2)).catch((e) => { console.log('NOT MEASURED:', e.message); process.exit(2); }); else send(argv);
