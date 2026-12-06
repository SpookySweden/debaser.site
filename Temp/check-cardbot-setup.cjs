/*
 * CARDBOT push 0 (SPEC-cardbot.md "The setup step"): scripts/setup/RUN-ME-hearthstone-logs.cmd, run for real through
 * cmd.exe, but only against COPIES in a temp folder (the file's CARDBOT_SETUP_* overrides, honoured only inside the temp
 * folder). Never the real log.config, client.config or the game's folders. What matters:
 *   - log.config: [Power] gets LogLevel=1, FilePrinting=true, ConsolePrinting=true, ScreenPrinting=false, Verbose=true;
 *     every other section and line stays; the same in a second client folder (one with options.txt), not in Cache;
 *   - client.config: only FileSizeLimit.Int=-1 under [Log]; every other line kept; "kept N other lines" printed;
 *   - the Logs folder's contents move to <home>\Hearthstone-Logs and Logs becomes a junction to it;
 *   - a copy of each config is kept once (*.before-cardbot) with the original bytes;
 *   - a second run changes nothing (every file byte for byte, the junction too);
 *   - with the game "running" (a harmless stand-in process under another name) it refuses and changes nothing;
 *   - a sandbox outside the temp folder is not honoured (Test-Inside, taken from the file itself).
 * Run: node Temp/check-cardbot-setup.cjs [--file <copy of the .cmd>]   (Windows only)
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const ROOT = resolve(__dirname, '..');
const at = process.argv.indexOf('--file');
const SCRIPT = at > 0 ? resolve(process.argv[at + 1]) : join(ROOT, 'scripts', 'setup', 'RUN-ME-hearthstone-logs.cmd');

let passed = 0;
let failed = 0;
function ok(name, condition, detail = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
}

const HDT_LOG_CONFIG = [
  '[Achievements]',
  'LogLevel=1',
  'FilePrinting=True',
  'ConsolePrinting=False',
  'ScreenPrinting=False',
  'Verbose=False',
  '',
  '[Power]',
  'LogLevel=1',
  'FilePrinting=False',
  'Verbose=False',
  '',
  '[LoadingScreen]',
  'LogLevel=1',
  'FilePrinting=True',
  '',
].join('\r\n');
const CLIENT_CONFIG = ['[Config]', 'Version=3', 'Region=EU', '', '[Log]', 'FileSizeLimit.Int=20000', 'Other=3', ''].join('\n');

function write(file, text) {
  fs.mkdirSync(resolve(file, '..'), { recursive: true });
  fs.writeFileSync(file, text);
}

function makeSandbox() {
  const sb = fs.mkdtempSync(join(tmpdir(), 'cardbot-setup-'));
  const local = join(sb, 'local');
  const config = join(local, 'Blizzard', 'Hearthstone');
  const install = join(sb, 'install', 'Hearthstone');
  const home = join(sb, 'home');
  write(join(config, 'log.config'), HDT_LOG_CONFIG);
  write(join(config, 'options.txt'), 'graphicsquality=2\n');
  write(join(config, 'hs_beta', 'options.txt'), 'graphicsquality=1\n');
  fs.mkdirSync(join(config, 'Cache'), { recursive: true });
  write(join(install, 'Hearthstone.exe'), '');
  write(join(install, 'client.config'), CLIENT_CONFIG);
  write(join(install, 'Logs', 'Hearthstone_2026_12_05_10_00_00', 'Power.log'), 'D 10:00:00.0000000 GameState.DebugPrintPower() - CREATE_GAME\n');
  write(join(install, 'Logs', 'Hearthstone_2026_12_06_09_12_50', 'Power.log'), 'second\n');
  fs.mkdirSync(home, { recursive: true });
  return { sb, local, config, install, home, logs: join(install, 'Logs'), target: join(home, 'Hearthstone-Logs') };
}

function run(box, extra = {}) {
  const env = {
    ...process.env,
    CARDBOT_SETUP_SANDBOX: box.sb,
    CARDBOT_SETUP_LOCALAPPDATA: box.local,
    CARDBOT_SETUP_HOME: box.home,
    CARDBOT_SETUP_INSTALL: box.install,
    ...extra,
  };
  const result = spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', SCRIPT], { env, encoding: 'utf8', timeout: 120_000, windowsHide: true });
  return { status: result.status, out: `${result.stdout || ''}${result.stderr || ''}` };
}

// Every file under the sandbox with its bytes, and every junction with its target: the "nothing changed" yardstick.
function snapshot(dir, base = dir, into = {}) {
  for (const name of fs.readdirSync(dir)) {
    const full = join(dir, name);
    const key = full.slice(base.length);
    const link = fs.lstatSync(full);
    if (link.isSymbolicLink()) {
      into[key] = `-> ${fs.readlinkSync(full)}`;
      continue;
    }
    if (link.isDirectory()) {
      into[key] = '<dir>';
      snapshot(full, base, into);
    } else into[key] = fs.readFileSync(full).toString('base64');
  }
  return into;
}

const lines = (file) => fs.readFileSync(file, 'utf8').split(/\r?\n/);
function section(file, name) {
  const all = lines(file);
  const head = all.findIndex((l) => l.trim().toLowerCase() === `[${name.toLowerCase()}]`);
  if (head < 0) return null;
  const out = [];
  for (let i = head + 1; i < all.length && !all[i].trim().startsWith('['); i += 1) if (all[i].trim()) out.push(all[i].trim());
  return out;
}

if (process.platform !== 'win32') {
  console.log('SKIP check-cardbot-setup: Windows only');
  process.exit(0);
}
if (!fs.existsSync(SCRIPT)) {
  console.log(`FAIL the setup file is missing: ${SCRIPT}`);
  process.exit(1);
}

const POWER = ['LogLevel=1', 'FilePrinting=true', 'ConsolePrinting=true', 'ScreenPrinting=false', 'Verbose=true'];

// ---- First run ----
const box = makeSandbox();
const first = run(box);
ok('first run ends well', first.status === 0, `status ${first.status}\n${first.out}`);
const mainConfig = join(box.config, 'log.config');
// The keys already there are set where they stand (LogLevel, FilePrinting, Verbose) and the missing two follow them:
// exactly the five, each once, with these values; their order means nothing to the game.
const asSet = (list) => JSON.stringify([...list].sort());
ok('[Power] is complete: the five settings, each once', asSet(section(mainConfig, 'Power')) === asSet(POWER), JSON.stringify(section(mainConfig, 'Power')));
ok('[Power] keys already there were set in place', JSON.stringify(section(mainConfig, 'Power').slice(0, 3)) === JSON.stringify(['LogLevel=1', 'FilePrinting=true', 'Verbose=true']), JSON.stringify(section(mainConfig, 'Power')));
ok('[Achievements] kept as it was', JSON.stringify(section(mainConfig, 'Achievements')) === JSON.stringify(['LogLevel=1', 'FilePrinting=True', 'ConsolePrinting=False', 'ScreenPrinting=False', 'Verbose=False']));
ok('[LoadingScreen] kept as it was', JSON.stringify(section(mainConfig, 'LoadingScreen')) === JSON.stringify(['LogLevel=1', 'FilePrinting=True']));
ok('section order kept', lines(mainConfig).filter((l) => l.startsWith('[')).join(',') === '[Achievements],[Power],[LoadingScreen]');
ok('log.config copy kept with the original bytes', fs.existsSync(`${mainConfig}.before-cardbot`) && fs.readFileSync(`${mainConfig}.before-cardbot`, 'utf8') === HDT_LOG_CONFIG);
const betaConfig = join(box.config, 'hs_beta', 'log.config');
ok('the second client folder gets [Power] too', fs.existsSync(betaConfig) && asSet(section(betaConfig, 'Power')) === asSet(POWER));
ok('Cache gets no log.config', !fs.existsSync(join(box.config, 'Cache', 'log.config')));
ok('it says which folders it set', /hs_beta/.test(first.out));
const clientFile = join(box.install, 'client.config');
ok('client.config [Log] has FileSizeLimit.Int=-1 and keeps Other=3', JSON.stringify(section(clientFile, 'Log')) === JSON.stringify(['FileSizeLimit.Int=-1', 'Other=3']), JSON.stringify(section(clientFile, 'Log')));
ok('client.config [Config] kept', JSON.stringify(section(clientFile, 'Config')) === JSON.stringify(['Version=3', 'Region=EU']));
ok('client.config: "kept 3 other lines" printed', /client\.config: kept 3 other lines/.test(first.out), first.out);
ok('client.config copy kept with the original bytes', fs.readFileSync(`${clientFile}.before-cardbot`, 'utf8') === CLIENT_CONFIG);
ok('both launch folders moved', fs.existsSync(join(box.target, 'Hearthstone_2026_12_05_10_00_00', 'Power.log')) && fs.existsSync(join(box.target, 'Hearthstone_2026_12_06_09_12_50', 'Power.log')));
const logsLink = fs.existsSync(box.logs) ? fs.lstatSync(box.logs) : null;
ok('Logs is now a junction', Boolean(logsLink && logsLink.isSymbolicLink()));
ok('the junction points at the home folder', Boolean(logsLink && resolve(fs.readlinkSync(box.logs)).toLowerCase() === resolve(box.target).toLowerCase()), logsLink ? fs.readlinkSync(box.logs) : 'none');
ok('a file through the junction is the moved file', fs.existsSync(join(box.logs, 'Hearthstone_2026_12_06_09_12_50', 'Power.log')) && fs.readFileSync(join(box.logs, 'Hearthstone_2026_12_06_09_12_50', 'Power.log'), 'utf8') === 'second\n');
ok('it prints the folder to pick', first.out.includes(box.target), first.out);

// ---- Second run: nothing changes ----
const before = snapshot(box.sb);
const second = run(box);
ok('second run ends well', second.status === 0, `status ${second.status}\n${second.out}`);
const after = snapshot(box.sb);
const changed = Object.keys({ ...before, ...after }).filter((k) => before[k] !== after[k]);
ok('second run changes nothing', changed.length === 0, changed.join(', '));
ok('second run says unchanged for each part', /log\.config: already set/.test(second.out) && /client\.config: already set/.test(second.out) && /already a junction/.test(second.out), second.out);

// ---- With the game running: refuses, changes nothing ----
const busy = makeSandbox();
const stand = join(busy.sb, 'cardbot-fake-hs.exe');
fs.copyFileSync(join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'PING.EXE'), stand);
const game = spawn(stand, ['-n', '60', '127.0.0.1'], { stdio: 'ignore', windowsHide: true });
spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'ping -n 2 127.0.0.1 >nul'], { windowsHide: true }); // let it start
const busyBefore = snapshot(busy.sb);
const refused = run(busy, { CARDBOT_SETUP_PROCESS: 'cardbot-fake-hs' });
game.kill();
ok('refuses while the game runs (status 2)', refused.status === 2, `status ${refused.status}\n${refused.out}`);
ok('says close Hearthstone first', /close Hearthstone first/.test(refused.out), refused.out);
const busyAfter = snapshot(busy.sb);
const busyChanged = Object.keys({ ...busyBefore, ...busyAfter }).filter((k) => k !== '\\cardbot-fake-hs.exe' && busyBefore[k] !== busyAfter[k]);
ok('refusing changes nothing', busyChanged.length === 0, busyChanged.join(', '));

// ---- The sandbox is honoured only inside the temp folder (the file's own Test-Inside) ----
const text = fs.readFileSync(SCRIPT, 'utf8');
const fn = text.match(/function Test-Inside[\s\S]*?\r?\n\}/);
ok('Test-Inside is in the file', Boolean(fn));
if (fn) {
  const probe = `${fn[0]}\n$t=[IO.Path]::GetTempPath()\n` +
    "Write-Output ('A=' + (Test-Inside (Join-Path $t 'cardbot-x') $t))\n" +
    "Write-Output ('B=' + (Test-Inside 'C:\\DRIVES\\G\\debaser.site' $t))\n" +
    "Write-Output ('C=' + (Test-Inside ($t.TrimEnd('\\') + '-evil\\x') $t))\n";
  const r = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', probe], { encoding: 'utf8', windowsHide: true });
  ok('a folder in temp is inside', /A=True/.test(r.stdout), r.stdout + r.stderr);
  ok('the repo is not inside temp', /B=False/.test(r.stdout), r.stdout);
  ok('a look-alike name beside temp is not inside', /C=False/.test(r.stdout), r.stdout);
}
ok('no real user path typed into the file (A8)', !/lukek/i.test(text));

for (const b of [box, busy]) {
  try {
    if (fs.existsSync(b.logs) && fs.lstatSync(b.logs).isSymbolicLink()) fs.rmdirSync(b.logs);
    fs.rmSync(b.sb, { recursive: true, force: true });
  } catch {}
}

console.log(`check-cardbot-setup: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
