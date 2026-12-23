/* THE LAPTOP'S NUMBER for the page: node Temp/planet-hand/laptop.cjs from SERVER. As scripts/omega-fast-enough.cjs does it: the worker's slot, alone, only
   while plugged in; its own folder made and removed, nothing else touched; it ends when SERVER goes, and after 12 minutes whatever happens. */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'); const { spawn, spawnSync, execFileSync } = require('node:child_process');
const LAPTOP = 'C:\\debaser-worker', OWN = /^planet-hand-[a-z0-9]+$/;
const here = process.argv[2] === '--here' ? process.argv[3] : null;
const wipe = (dir) => { if (OWN.test(path.win32.basename(dir))) try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* the sender removes it too */ } };
async function there(dir) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  let browser = null; const quit = async (code) => { try { await Promise.race([browser?.close(), new Promise((r) => setTimeout(r, 4000))]); } catch { /* gone */ } wipe(dir); process.exit(code); };
  process.stdin.on('end', () => quit(4)); process.stdin.on('error', () => quit(4)); process.stdin.resume();
  const rules = path.join(LAPTOP, 'worker-slots.cjs'), fresh = () => { delete require.cache[require.resolve(rules)]; return require(rules); };
  const want = { kind: 'speed', group: 'PLANET-HAND', alone: true, resources: ['here:omega-fast'], needGB: 1 }; let slots = fresh(), taken = slots.takeSlot(want, { id: path.basename(dir) });
  for (let k = 0; !taken.slot; k += 1) { console.log(`waiting for the laptop (${taken.why})`); if (k > 8) { console.log('NOT MEASURED: the laptop was not free'); return 3; } await new Promise((r) => setTimeout(r, 60000)); slots = fresh(); taken = slots.takeSlot(want, { id: path.basename(dir) }); }
  setTimeout(() => { console.log('(stopped at 12 minutes)'); try { slots.releaseSlot(taken.slot); } catch { /* stale */ } quit(1); }, 12 * 60000).unref();
  try {
    const lane = fs.readdirSync(path.join(LAPTOP, 'lane')).map((d) => path.join(LAPTOP, 'lane', d, 'node_modules')).find((d) => fs.existsSync(path.join(d, 'playwright-core', 'package.json')));
    const { chromium } = require(path.join(lane, 'playwright-core'));
    browser = await chromium.launch({ executablePath: ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((f) => fs.existsSync(f)), headless: true, args: ['--no-first-run', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu'] });
    console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, headless Edge, 1920 x 1080`);
    console.log('| dots of | what | a picture: middle / slow ms | pictures a second | the land: a step, ms | keeps up |\n|---|---|---|---|---|---|');
    for (const dot of [4, 5, 6]) {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
      await page.goto(`file:///${path.join(dir, 'page.html').replace(/\\/g, '/')}?dot=${dot}`);
      await page.waitForFunction(() => document.getElementById('say').textContent.includes('HOLD THE MOUSE'), null, { timeout: 120000 }); await page.waitForTimeout(2500);
      const measure = async (what) => { const g = await page.evaluate(async () => { const S = HAND.S; S.log = []; S.lands = []; await new Promise((r) => setTimeout(r, 7000)); const l = S.log, d = S.lands; S.log = null; S.lands = null; const at = (v, q) => [...v].sort((a, b) => a - b)[Math.floor(v.length * q)]; const done = d.reduce((a, b) => a + b[1], 0); return { mid: at(l.map((v) => v[0]), 0.5), slow: at(l.map((v) => v[0]), 0.95), fps: l.length / 7, step: d.reduce((a, b) => a + b[0], 0) / Math.max(1, done), pace: done / 7 }; }); console.log(`| ${dot} | ${what} | ${g.mid.toFixed(1)} / ${g.slow.toFixed(1)} | ${g.fps.toFixed(0)} | ${g.step.toFixed(1)} | ${g.pace.toFixed(0)} steps a second |`); };
      await measure('whole block');
      await page.mouse.move(900, 500); await page.mouse.down(); await measure('raining on it'); await page.mouse.up();
      for (let k = 0; k < 9; k += 1) await page.keyboard.press('ArrowUp'); await page.waitForTimeout(600); await measure('close up');
      if (dot === 4) { await page.getByText('FAST').click(); await measure('close up, FAST'); }
      await page.close();
    }
    return 0;
  } finally { try { await browser?.close(); } catch { /* gone */ } slots.releaseSlot(taken.slot); }
}
async function send() {
  const id = `planet-hand-${Date.now().toString(36)}`, dir = `${LAPTOP}\\speed\\${id}`, page = path.join(__dirname, 'out', 'planet-hand.html');
  const ssh = (cmd) => spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', 'laptop', cmd], { encoding: 'utf8', windowsHide: true, timeout: 40000 });
  execFileSync(process.execPath, [path.join(__dirname, 'build.cjs')]);
  if (ssh(`mkdir "${dir}"`).status !== 0) { console.log('NOT MEASURED: the laptop does not answer (off, asleep or away)'); return 3; }
  try {
    for (const [from, name] of [[page, 'page.html'], [__filename, 'laptop.cjs']]) if (spawnSync('scp', ['-q', from, `laptop:/${dir.replace(/\\/g, '/')}/${name}`], { timeout: 90000, windowsHide: true }).status !== 0) throw new Error(`could not send ${name}`);
    return await new Promise((done) => { const child = spawn('ssh', ['-o', 'BatchMode=yes', 'laptop', `node "${dir}\\laptop.cjs" --here "${dir}"`], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true }); child.on('close', (c) => done(c ?? 1)); });
  } finally { if (OWN.test(id)) ssh(`if exist "${dir}" rmdir /s /q "${dir}"`); }
}
(here ? there(here).then((c) => { wipe(here); process.exit(c); }) : send().then((c) => { process.exitCode = c; })).catch((e) => { console.log(`NOT MEASURED: ${e.message}`); if (here) wipe(here); process.exit(2); });
