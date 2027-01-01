/* HIS LAPTOP, its own browser and its own card: 60 seconds by wheel and drag. From SERVER:
 *   node Temp/WEB-LIVE/fly.cjs <cloth folder> [--sizes 384x216,600x323] [--by card,compute,kernel] [--seconds 60] [--near 1.5] [--look 9.5,9.5:120 --out <folder>]
 *   node Temp/WEB-LIVE/fly.cjs --clean     (the cloth stays there between flights, in web-approach-cloth: this takes it away)
 * Sends this folder's bundle and the cloth to a folder of its own there, takes the worker's slot alone (plugged in only), flies,
 * and takes its own folder away again. It stops only the browser it started. Never run on SERVER: that end only sends and prints. */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawn, spawnSync } = require('node:child_process');
const argv = process.argv.slice(2); const opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv.splice(i, 2)[1]; };
const HOST = 'laptop', LAPTOP = 'C:\\debaser-worker', OWN = /^web-approach-[a-z0-9]+$/;
const sizes = opt('--sizes', '384x216,600x323'), bys = opt('--by', 'card'), seconds = Number(opt('--seconds', 60)), near = Number(opt('--near', 1.5)), here = opt('--here', ''), split = argv.includes('--split'), tries = opt('--tries', ''), look = opt('--look', ''), out = opt('--out', '');
const KEPT = `${LAPTOP}\\speed\\web-approach-cloth`; /* --look: pictures by its own card, brought home to --out; --seconds 0: no flight */
/* --tries <file.json>: { name: [[from, to], ...] }: words swapped in cloth-card.ts; each is only split, not flown (to learn what costs what). */
const mid = (a, q = 0.5) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; };

async function fly(dir) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  const gone = (code) => { if (!look) try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* only ever this run's own */ } process.exit(code); };
  let browser = null; const quit = async () => { try { await Promise.race([browser?.close(), new Promise((r) => setTimeout(r, 5000))]); } catch { /* gone */ } gone(4); };
  process.stdin.on('end', quit); process.stdin.on('error', quit); process.stdin.resume();
  const rules = path.join(LAPTOP, 'worker-slots.cjs'); const slots = require(rules); const t0 = Date.now(); let taken;
  for (;;) { delete require.cache[require.resolve(rules)]; taken = require(rules).takeSlot({ kind: 'speed', group: 'WEB-APPROACH', alone: true, resources: ['here:omega-fast'], needGB: 1 }, { id: path.basename(dir) }); if (taken.slot) break; console.log(`waiting for the laptop (${taken.why})`); if (Date.now() - t0 > 20 * 60000) { console.log('NOT MEASURED: not free for 20 minutes'); gone(3); } await new Promise((r) => setTimeout(r, 30000)); }
  setTimeout(() => { console.log('(stopped at 20 minutes: the laptop is shared)'); slots.releaseSlot(taken.slot); void quit(); }, 20 * 60000).unref();
  try {
    const { serve } = require(path.join(dir, 'bundle.cjs')); const { chromium } = require(require.resolve('playwright-core', { paths: [process.env.NODE_PATH] }));
    const { server, at } = await serve(require(require.resolve('typescript', { paths: [process.env.NODE_PATH] })), dir, KEPT);
    const exe = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((f) => fs.existsSync(f));
    console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads`);
    if (tries) {
      const list = JSON.parse(fs.readFileSync(path.join(dir, 'tries.json'), 'utf8')); browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-first-run', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
      for (const round of [1, 2]) for (const [name, swaps] of Object.entries(list)) { const one = await serve(require(require.resolve('typescript', { paths: [process.env.NODE_PATH] })), dir, KEPT, (file, text) => { if (file === 'cloth-card') for (const [a, b] of swaps) { if (!text.includes(a)) throw new Error(`nothing to try: ${a}`); text = text.split(a).join(b); } return text; });
        const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); await page.goto(one.at); const [c, h] = sizes.split(',')[0].split('x').map(Number);
        try { await page.evaluate(([a, b]) => window.begin(a, b, 'card'), [c, h]); const s = await page.evaluate(() => window.ask({ kind: 'split', seconds: [0, 5.5, 9.5] }, 'split')); for (const r of s.rows) console.log(`TRY ${round} ${name.padEnd(22)} ${r.second} s: ${r.steps.map(([n, v]) => `${n} ${v.toFixed(1)}`).join(', ')}`); } catch (e) { console.log(`TRY ${name}: ${e.message.slice(0, 300)}`); }
        await page.close(); one.server.close(); }
      await browser.close(); browser = null; server.close(); slots.releaseSlot(taken.slot); return gone(0);
    }
    for (const size of sizes.split(',')) for (const by of bys.split(',')) {
      const [cells, high] = size.split('x').map(Number);
      browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-first-run', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-unsafe-webgpu'] });
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); page.on('console', (m) => console.log('   page:', m.text().slice(0, 300))); await page.goto(at);
      const card = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return gl ? gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'none'; });
      const open = await page.evaluate(([c, h, b]) => window.begin(c, h, b), [cells, high, by]); await page.evaluate((n) => window.draw.postMessage({ kind: 'near', near: n }), near);
      console.log(`${size} by ${open.by}; the card: ${card}`);
      for (const l of look ? look.split(',') : []) { const [s, r] = l.split(':').map(Number); const got = await page.evaluate(([a, b]) => window.still(a, b), [s, r || 0]); const { write } = require(path.join(dir, 'png.cjs')); fs.mkdirSync(path.join(dir, 'out'), { recursive: true }); write(path.join(dir, 'out', `${l.replace(':', 'r')}-${open.by}-${cells}.png`), Buffer.from(got.px, 'base64'), got.cells, got.high); console.log(`LOOK ${size} ${open.by} ${l}: ${(got.pieces / 1e6).toFixed(2)} M pieces, ${got.galaxies} galaxies`); }
      if (split) { const s = await Promise.race([page.evaluate(() => window.ask({ kind: 'split', seconds: [0, 3, 5.5, 8, 9.5] }, 'split')), new Promise((_, no) => setTimeout(() => no(new Error('the split took over two minutes')), 120000))]); for (const r of s.rows) console.log(`SPLIT ${size} ${r.second} s: ${(r.pieces / 1e6).toFixed(2)} M pieces; ms ${r.steps.map(([n, v]) => `${n} ${v.toFixed(1)}`).join(', ')}`); }
      if (look) await page.evaluate(() => window.draw.postMessage({ kind: 'rest', on: false })); // (a still leaves it at rest)
      if (seconds === 0) { await browser.close(); browser = null; continue; }
      await page.waitForTimeout(1500); await page.evaluate(() => window.ask({ kind: 'times' }, 'times'));
      // By wheel and drag, as a hand does: notches in bursts, in and out and in again, drags between and during.
      const all = await page.evaluate(async (long) => {
        const d = window.draw, wait = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = performance.now(), rows = []; let n = 0, way = -1;
        while (performance.now() - t0 < long * 1000) {
          const s = (performance.now() - t0) / 1000; d.postMessage({ kind: 'wheel', by: way * 100 });
          if (n % 30 === 12) { d.postMessage({ kind: 'press', x: 0.5, y: 0.5, when: performance.now() }); for (let k = 0; k < 24; k += 1) { await wait(16); d.postMessage({ kind: 'drag', x: 0.5, y: 0.5 + 0.012 * k * (n % 60 === 12 ? 1 : -1), when: performance.now() }); } d.postMessage({ kind: 'release', when: performance.now() }); }
          n += 1; await wait(90 + 60 * Math.sin(n)); if (n % 62 === 0) way = -way;
          if (n % 10 === 0) { const t = await window.ask({ kind: 'times' }, 'times'); rows.push({ s, ...t }); }
        }
        const t = await window.ask({ kind: 'times' }, 'times'); rows.push({ s: long, ...t }); return rows;
      }, seconds);
      const join = (k, pick = () => true) => all.filter(pick).flatMap((r) => r[k]); const tell = (name, pick) => { const b = join('between', pick); if (b.length) console.log(`FLOWN ${size} ${by} ${name}: ${b.length} pictures, from one to the next middle ${mid(b).toFixed(1)} ms, one in twenty over ${mid(b, 0.95).toFixed(1)}, one in a hundred ${mid(b, 0.99).toFixed(1)}, worst ${Math.max(...b).toFixed(0)}; THE CARD middle ${mid(join('card', pick)).toFixed(1)}, one in twenty over ${mid(join('card', pick), 0.95).toFixed(1)} (${join('card', pick).length}); this thread ${mid(join('took', pick)).toFixed(1)} / ${mid(join('took', pick), 0.95).toFixed(1)}; pieces at most ${(Math.max(...join('pieces', pick)) / 1e6).toFixed(2)} M; waiting for ${mid(join('missing', pick), 0.95)} tiles one in twenty`); };
      tell('whole', () => true); for (const [a, b] of [[0, 3], [3, 5.5], [5.5, 8], [8, 9.6]]) tell(`at ${a} to ${b} s of the film`, (r) => r.second >= a && r.second < b);
      const memory = await page.evaluate(() => performance.measureUserAgentSpecificMemory?.().then((m) => m.bytes).catch(() => 0) ?? performance.memory?.usedJSHeapSize ?? 0); const held = spawnSync('tasklist', ['/v', '/fo', 'csv', '/nh', '/fi', `IMAGENAME eq ${path.basename(exe)}`], { encoding: 'utf8' }).stdout; void held;
      console.log(`MEMORY ${size} ${by}: page ${(memory / 1e6).toFixed(0)} MB`); await browser.close(); browser = null;
    }
    server.close();
  } finally { slots.releaseSlot(taken.slot); }
  gone(0);
}
async function send(cloth) {
  const ROOT = path.join(__dirname, '../..'); const id = `web-approach-${Date.now().toString(36)}`, dir = `${LAPTOP}\\speed\\${id}`; const ssh = (cmd, o) => spawnSync('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { encoding: 'utf8', windowsHide: true, ...o });
  const box = fs.mkdtempSync(path.join(os.tmpdir(), 'web-approach-')); fs.mkdirSync(path.join(box, 'app/lib/backdrops/cyclical'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'app/lib/backdrops/cyclical')).filter((n) => /^cloth/.test(n))) fs.copyFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical', f), path.join(box, 'app/lib/backdrops/cyclical', f));
  for (const f of ['bundle.cjs', 'fly.cjs', 'png.cjs']) fs.copyFileSync(path.join(__dirname, f), path.join(box, f));
  if (tries) fs.copyFileSync(tries, path.join(box, 'tries.json'));
  const tar = `${box}.tar`; const TAR = 'C:\\Windows\\System32\\tar.exe', SCP = 'C:\\Windows\\System32\\OpenSSH\\scp.exe'; /* (Git's own read C: as a computer's name.) */ spawnSync(TAR, ['-cf', tar, '-C', box, '.'], { stdio: 'inherit' });
  try {
    if (ssh(`mkdir "${dir}"`, { timeout: 30000 }).status !== 0) { console.log('NOT MEASURED: the laptop does not answer'); return 3; }
    if (spawnSync(SCP, ['-q', tar, `${HOST}:/${dir.replace(/\\/g, '/')}/all.tar`], { timeout: 300000, windowsHide: true }).status !== 0) throw new Error('could not send');
    if (!ssh(`if exist "${KEPT}\\cloth.json" echo there`, { timeout: 30000 }).stdout.includes('there')) { const c = `${box}-cloth.tar`; spawnSync(TAR, ['-cf', c, '-C', cloth, '.'], { stdio: 'inherit' }); ssh(`mkdir "${KEPT}"`); const r = spawnSync(SCP, ['-q', c, `${HOST}:/${KEPT.replace(/\\/g, '/')}/all.tar`], { timeout: 600000, windowsHide: true }); fs.rmSync(c, { force: true }); if (r.status !== 0) throw new Error('could not send the cloth'); ssh(`cd /d "${KEPT}" & tar -xf all.tar & del all.tar`); }
    const cmd = `cd /d "${dir}" & tar -xf all.tar & (for /d %d in (${LAPTOP}\\lane\\*) do @if exist %d\\node_modules\\typescript\\package.json set "NODE_PATH=%d\\node_modules") & cmd /v:on /c node "${dir}\\fly.cjs" --here "${dir}" --sizes ${sizes} --by ${bys} --seconds ${seconds} --near ${near}${split ? ' --split' : ''}${tries ? ' --tries yes' : ''}${look ? ` --look ${look}` : ''}`;
    return await new Promise((done) => { const c = spawn('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true }); c.on('close', (code) => { if (look && out) { fs.mkdirSync(out, { recursive: true }); spawnSync(SCP, ['-q', '-r', `${HOST}:/${dir.replace(/\\/g, '/')}/out/.`, out], { windowsHide: true, stdio: 'inherit' }); } done(code ?? 1); }); });
  } finally { fs.rmSync(tar, { force: true }); fs.rmSync(box, { recursive: true, force: true }); if (OWN.test(id)) for (let n = 0; n < 3 && ssh(`if exist "${dir}" echo there`, { timeout: 30000 }).stdout.includes('there'); n += 1) ssh(`if exist "${dir}" rmdir /s /q "${dir}"`, { timeout: 60000 }); }
}
if (argv.includes('--clean')) { console.log(spawnSync('ssh', ['-o', 'BatchMode=yes', HOST, `if exist "${KEPT}" rmdir /s /q "${KEPT}" & dir /b "${LAPTOP}\\speed"`], { encoding: 'utf8', windowsHide: true }).stdout); } else if (fs.existsSync('I:/DEBASER/sessions/MATCH-ON')) console.log('MATCH-ON: not now'); else if (here) fly(here).catch((e) => { console.log('NOT MEASURED:', e.message); process.exit(2); }); else send(path.resolve(argv[0])).then((c) => { process.exitCode = c; });
