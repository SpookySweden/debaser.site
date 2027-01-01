/* For ride.cjs: from the hand's move to the picture that shows it, the beat on the screen itself, and his room's page behind the web.
 * How it is known: the page notes each move's own time (the browser's, as it came in); the drawing thread notes which picture was the first made after
 * it, when that picture was handed to the card and when the card had done it; the browser's trace says when each picture came onto the screen
 * ("Display::FrameDisplayed"). One mark in each thread sets all clocks to the trace's. Nothing of the page's own code is changed. */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const Module = require('node:module'); const { spawn } = require('node:child_process');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; };
const four = (a) => `${at(a, 0.5).toFixed(1)} / one in twenty ${at(a, 0.95).toFixed(1)} / one in a hundred ${at(a, 0.99).toFixed(1)} / worst ${at(a, 1).toFixed(0)}`;

/** Playwright tells every page that it is in front; here a page must know it when it is covered, as his are. */
exports.playwright = () => {
  const load = Module._extensions['.js']; let swapped = 0;
  Module._extensions['.js'] = function (module, file) {
    if (!/playwright-core[\\/]lib[\\/]/.test(file)) return load(module, file);
    const text = fs.readFileSync(file, 'utf8'); const own = text.replace(/("Emulation\.setFocusEmulationEnabled",\s*\{\s*enabled:\s*)true/g, (_, a) => { swapped += 1; return `${a}!globalThis.NATURAL`; });
    return own === text ? load(module, file) : module._compile(own, file);
  };
  try { const { chromium } = require('playwright-core'); if (!swapped) throw new Error("playwright's word that every page is in front was not found"); return chromium; } finally { Module._extensions['.js'] = load; }
};
exports.natural = (on) => { globalThis.NATURAL = on; };

/** Somebody came back to the computer: the ride ends at once, and none follows. */
exports.watch = () => {
  const code = `Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class Idle { [StructLayout(LayoutKind.Sequential)] struct L { public uint s; public uint t; } [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref L l); public static uint Ms() { L l = new L(); l.s = 8; if (!GetLastInputInfo(ref l)) return 0; return unchecked((uint)Environment.TickCount - l.t); } }'; while ($true) { [Idle]::Ms(); Start-Sleep -Seconds 2 }`;
  const c = spawn('powershell', ['-NoProfile', '-Command', code], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  c.stdout.on('data', (d) => { for (const l of String(d).split(/\s+/).filter(Boolean)) if (Number(l) < 60000) { console.log('STOPPED: somebody touched the computer'); fs.writeFileSync('stop', ''); c.kill(); spawn('taskkill', ['/PID', String(process.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true, detached: true }); } });
  process.on('exit', () => c.kill()); c.unref(); c.stdout.unref();
};

async function bounds(page, b) {
  const c = await page.context().newCDPSession(page);
  try { const { windowId } = await c.send('Browser.getWindowForTarget'); await c.send('Browser.setWindowBounds', { windowId, bounds: b }); } catch (e) { console.log(`     (the window's place: ${e.message.split('\n')[0].slice(0, 100)})`); } finally { await c.detach(); }
}
exports.front = async (page) => { await bounds(page, { windowState: 'fullscreen' }); await page.bringToFront(); await sleep(800); };

/** His room must know that it is covered; where the browser doesn't tell it, its window is put away. */
exports.covered = async (room) => {
  const gone = async (ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(300)) if (await room.evaluate(() => document.visibilityState) === 'hidden') return true; return false; };
  if (await gone(6000)) { console.log('     his room knows by itself that it is covered'); return; }
  await bounds(room, { windowState: 'minimized' }); console.log(`     his room was NOT told that it is covered; its window put away: ${await gone(3000) ? 'hidden' : 'STILL VISIBLE'}`);
};

/** His room's page as he has it: signed in (a made-up person in the browser's own store), OMEGA at HIGH and CYCLE 10, a video on in his own room. */
exports.room = async (browser, base, window_, out) => {
  const context = await browser.newContext({ viewport: window_ ? null : { width: 1440, height: 860 } });
  await context.addInitScript(() => {
    try {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', cycle: 10 }));
      if (!localStorage.getItem('debaser.auth.mock.v1')) localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true }], bannedIds: [], sessionUserId: 'drive-user' }));
    } catch { /* a page with no store */ }
  });
  const page = await context.newPage(); page.setDefaultTimeout(12000); if (window_) await bounds(page, { left: 60, top: 40, width: 1440, height: 900 });
  const t0 = Date.now(); let has = 'nothing';
  try {
    await page.goto(`${base}/stream`, { waitUntil: 'domcontentloaded' }); await sleep(2500); has = 'the page';
    await page.getByRole('button', { name: /GO LIVE|BACK TO YOUR ROOM/ }).first().click(); await sleep(500);
    const start = page.locator('[data-go-live-start]'); if ((await start.count()) > 0) await start.click();
    await page.waitForSelector('[data-room-picture]'); has = 'the room'; await sleep(1000);
    const shut = page.getByRole('dialog').getByRole('button', { name: /^Close/ }); if ((await shut.count()) > 0) await shut.last().click({ timeout: 2000 }).catch(() => undefined); else await page.keyboard.press('Escape'); await sleep(400);
    await page.locator('#stream-queue-search').count() || await page.getByRole('button', { name: '[ QUEUE ]' }).last().click(); await sleep(400);
    const field = page.locator('#stream-queue-search'); await field.fill('https://www.youtube.com/watch?v=aqz-KE-bpKQ'); await field.press('Enter');
    await page.waitForSelector('[data-room-picture] iframe', { state: 'attached' }); await sleep(3000); has = 'the room with its video';
  } catch (e) { console.log(`     (his room: ${e.message.split('\n')[0].slice(0, 160)})`); }
  await page.screenshot({ path: path.join(out, 'room-behind.png') }).catch(() => undefined);
  const plays = []; for (const f of page.frames()) if (/youtube/.test(f.url())) plays.push(await f.evaluate(async () => { const v = document.querySelector('video'); if (!v) return 'no video'; const a = v.currentTime; await new Promise((r) => setTimeout(r, 700)); return v.currentTime > a ? 'plays' : 'stands'; }).catch(() => 'not read'));
  console.log(`     behind it: ${has} (${plays.join(', ') || 'no player'}), ${await page.evaluate(() => document.querySelectorAll('canvas').length)} canvases, after ${Date.now() - t0} ms`);
  return page;
};

/** From now until `end()`. */
exports.begin = async (browser, page, draw) => {
  await draw.evaluate(() => {
    const I = (self.__hand = { came: [], pics: [], ticks: 0 }); let first = 0, due = false;
    const on = self.onmessage; self.onmessage = (e) => { if (e.data.kind === 'wheel' || e.data.kind === 'drag') I.came.push([performance.now(), -1, I.ticks]); on(e); };
    const beat = self.requestAnimationFrame.bind(self); self.requestAnimationFrame = (f) => beat((t) => { I.ticks += 1; f(t); });
    const get = GPUCanvasContext.prototype.getCurrentTexture; GPUCanvasContext.prototype.getCurrentTexture = function () { due = true; return get.call(this); };
    const submit = GPUQueue.prototype.submit; GPUQueue.prototype.submit = function (list) {
      submit.call(this, list); if (!due) return; due = false; const n = I.pics.length; const one = [performance.now(), -1]; I.pics.push(one);
      for (; first < I.came.length; first += 1) { I.came[first][1] = n; I.came[first][2] = I.ticks - I.came[first][2]; }
      this.onSubmittedWorkDone().then(() => { one[1] = performance.now(); });
    };
  });
  await page.evaluate(() => { const H = (window.__hand = []); window.addEventListener('wheel', (e) => { if (!e.ctrlKey) H.push(e.timeStamp); }, { capture: true, passive: true }); window.addEventListener('pointermove', (e) => { if (e.buttons & 1) H.push(e.timeStamp); }, { capture: true, passive: true }); });
  await browser.startTracing(page, { categories: ['-*', 'benchmark', 'viz', 'blink.user_timing'] });
  const mark = async () => { const m = (name) => { performance.mark(name); return performance.getEntriesByName(name).at(-1).startTime; }; return [await page.evaluate(m, 'ride-page'), await draw.evaluate(m, 'ride-draw')]; };
  const marked = await mark();
  return {
    async end() {
      await sleep(500); const hand = await page.evaluate(() => window.__hand); const steps = (await page.evaluate(() => window.__steps ?? [])).slice(1).map((s) => s[1]); const whole = await page.evaluate(() => window.__all ?? null); const { came, pics } = await draw.evaluate(() => self.__hand); const raw = await browser.stopTracing();
      const said = [`trace of ${(raw.length / 1e6).toFixed(0)} MB`]; const all = JSON.parse(raw.toString()); const events = all.traceEvents ?? all;
      const tsOf = (name) => events.find((e) => e.name === name)?.ts / 1000; const offPage = tsOf('ride-page') - marked[0], offDraw = tsOf('ride-draw') - marked[1];
      const shown = events.filter((e) => /FrameDisplayed/.test(e.name)).map((e) => e.ts / 1000).sort((a, b) => a - b);
      const names = {}; if (!shown.length) { for (const e of events) if (/isplay|resent|wap/.test(e.name)) names[e.name] = (names[e.name] ?? 0) + 1; said.push(`no word of the screen's pictures; what there is: ${JSON.stringify(names).slice(0, 700)}`); }
      if (!Number.isFinite(offPage) || !Number.isFinite(offDraw)) { said.push(`the clocks could not be set to one another (${offPage}, ${offDraw})`); return said; }
      const P = pics.map(([s, d]) => ({ s: s + offDraw, d: (d < 0 ? s : d) + offDraw, on: NaN, late: NaN }));
      // Each picture, in its turn, the first that the screen showed once the card had done it; and, from behind, the last it can have been (`late`).
      let k = 0; for (const p of P) { while (k < shown.length && shown[k] < p.d - 1) k += 1; if (k < shown.length && shown[k] - p.d < 400) { p.on = shown[k]; k += 1; } }
      const chains = []; for (const p of P) { const c = chains.at(-1); if (c && p.s - c.at(-1).s < 150) c.push(p); else chains.push([p]); }
      let more = 0; chains.forEach((c, n) => { const stop = chains[n + 1]?.[0].s ?? Infinity; let j = shown.filter((t) => t < stop && t < c.at(-1).s + 400).length - 1; const seen = shown.filter((t) => t >= c[0].s && t < stop && t < c.at(-1).s + 400).length; more += Math.abs(seen - c.length); for (let i = c.length - 1; i >= 0 && j >= 0; i -= 1, j -= 1) c[i].late = shown[j]; });
      const moves = came.map(([t, pic, ticks], n) => ({ hand: hand[n] + offPage, got: t + offDraw, p: P[pic], ticks })).filter((m) => m.p); const real = moves.filter((m) => m.ticks <= 6);
      said.push(`${hand.length} moves of the hand in the page, ${came.length} in the drawing thread${hand.length === came.length ? '' : ' (NOT THE SAME: the times below can not be trusted)'}; ${came.length - real.length} that moved nothing (at the way's end); ${P.length} pictures, ${shown.length} on the screen, ${more} of them without their fellow`);
      const edges = [-Infinity, ...steps.map((s) => s + offPage), Infinity]; const stays = whole !== null && whole > (steps.at(-1) ?? 0) ? whole + offPage : null; if (stays !== null) edges.splice(edges.length - 1, 0, stays);
      // Each picture's own pace: what its neighbours came at. Late: on the screen (or, where no word of the screen is, at the card) over a third longer after the last than that.
      for (const c of chains) c.forEach((p, n) => { const g = []; for (let k = Math.max(1, n - 6); k <= Math.min(c.length - 1, n + 6); k += 1) g.push(c[k].s - c[k - 1].s); p.pace = at(g, 0.5) > 25 ? 1000 / 30 : 1000 / 60; });
      for (let e = 1; e < edges.length; e += 1) { const lo = edges[e - 1] + (e > 1 ? 500 : 0), hi = edges[e]; const inside = (t) => t >= lo && t < hi; const some = real.filter((m) => inside(m.hand)); const mine = new Set(P.filter((p) => inside(p.s))); if (!some.length) continue; said.push(stays !== null && edges[e - 1] === stays ? 'AS IT STAYS (every tile there):' : e === 1 ? 'AT FIRST:' : 'AFTER THE STEP (from half a second on):');
      const to = (f) => some.map(f).filter(Number.isFinite);
      if (shown.length) { said.push(`FROM HAND TO PICTURE ON THE SCREEN, ms: ${four(to((m) => m.p.on - m.hand))}; over 100 ms ${to((m) => m.p.on - m.hand).filter((v) => v > 100).length} of ${some.length}`); said.push(`  the same, had each picture come as late as it can have: ${four(to((m) => m.p.late - m.hand))}`); }
      said.push(`from hand to the card's being done with it, ms: ${four(to((m) => m.p.d - m.hand))}`);
      said.push(`what it goes into, middle / one in twenty: hand to drawing thread ${at(to((m) => m.got - m.hand), 0.5).toFixed(1)} / ${at(to((m) => m.got - m.hand), 0.95).toFixed(1)}; waits for its turn and is made ready ${at(to((m) => m.p.s - m.got), 0.5).toFixed(1)} / ${at(to((m) => m.p.s - m.got), 0.95).toFixed(1)}; at the card ${at(to((m) => m.p.d - m.p.s), 0.5).toFixed(1)} / ${at(to((m) => m.p.d - m.p.s), 0.95).toFixed(1)}${shown.length ? `; to the screen ${at(to((m) => m.p.on - m.p.d), 0.5).toFixed(1)} / ${at(to((m) => m.p.on - m.p.d), 0.95).toFixed(1)}` : ''}`);
      let queue = 0; for (let n = 1; n < P.length; n += 1) if (mine.has(P[n]) && P[n].s < P[n - 1].d - 0.3) queue += 1; said.push(`handed to the card while it still had the one before: ${queue} of ${mine.size}`);
      { const V = 1000 / 60; const g = []; for (const c of chains) for (let n = 1; n < c.length; n += 1) if (mine.has(c[n])) g.push(c[n].s - c[n - 1].s); said.push(`from one handing over to the next: at sixty ${g.filter((v) => v < 1.5 * V).length}, at thirty ${g.filter((v) => v >= 1.5 * V && v < 2.6 * V).length}, longer ${g.filter((v) => v >= 2.6 * V).length}`);
        for (const [what, key] of [['HANDED OVER', 's'], ['DONE AT THE CARD', 'd'], ...(shown.length > 9 ? [['ON THE SCREEN', 'on']] : [])]) { const l = []; for (const c of chains) for (let n = 1; n < c.length; n += 1) if (mine.has(c[n])) { const gap = c[n][key] - c[n - 1][key]; if (Number.isFinite(gap)) l.push(gap > c[n].pace * 1.4 + 2 ? 1 : 0); } const late = l.reduce((a, b) => a + b, 0); said.push(`LATE ${what}: ${late} of ${l.length}, one in ${late ? Math.round(l.length / late) : 'none'}`); } }
      if (shown.length) { const gaps = []; for (const c of chains) for (let n = 1; n < c.length; n += 1) if (mine.has(c[n])) gaps.push(c[n].on - c[n - 1].on); const g = gaps.filter(Number.isFinite); const m = at(g, 0.5); const off = g.filter((v) => Math.abs(v - m) > 8).length; said.push(`ON THE SCREEN from one picture to the next, ms: ${four(g)}; off its beat (by over 8 ms) ${off} of ${g.length}, one in ${off ? Math.round(g.length / off) : 'none'}; over one and a half thirtieths ${g.filter((v) => v > 50.5).length}`); }
      }
      fs.writeFileSync(path.join(__dirname, `../shots/hand-${Date.now()}.json`), JSON.stringify({ steps, hand, came, pics, offPage, offDraw, shown, host: os.platform() })); return said;
    },
  };
};
