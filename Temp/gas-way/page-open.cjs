// The real page of a copy made by built.cjs, served on this machine and opened in Chromium: mock data, the live address shut. For page-drive.cjs and page-memory.cjs.
'use strict';
const { spawn } = require('node:child_process'), net = require('node:net'), path = require('node:path'), { env } = require('./built.cjs'), { chromium } = require('./chrome.cjs');
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
/** `minute`: the site's clock set to that minute of this hour, page and threads (it says how old the galaxy is). `address`: what stands behind the host. Gives the page, `sky(fn, arg)` (asked of the sky's own thread, where `__gas` is), `errors`, and `end()`. */
async function open(folder, { wide = 1920, tall = 1040, address = '/forum', server = false, minute = null, cycle = 60 } = {}) {
  const port = await new Promise((ok) => { const s = net.createServer().listen(0, () => { const { port: p } = s.address(); s.close(() => ok(p)); }); }), base = `http://localhost:${port}`;
  const site = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { cwd: path.resolve(folder), env, stdio: 'ignore' });
  for (let n = 0; ; n += 1) { if (await fetch(`${base}/forum`).then((r) => r.ok, () => false)) break; if (n > 60) { site.kill(); throw new Error('the page is not served'); } await nap(500); }
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'];
  const host = server ? await chromium.launchServer({ args }) : null, browser = host === null ? await chromium.launch({ args }) : await chromium.connect(host.wsEndpoint());
  const context = await browser.newContext({ viewport: { width: wide, height: tall } }), errors = [];
  await context.route(/supabase\.co|debaser\.site/, (r) => r.abort());
  // (The sky's thread gets its clock before the first word is said to it: what is said is held back till then.)
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; }, by = minute === null ? 0 : (minute - (Date.now() / 60_000) % 60) * 60_000;
  if (by !== 0) await context.addInitScript(shift, by);
  await context.addInitScript(([held, minutes]) => {
    window.__clockSet = !held; localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); if (e.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; }); if (window.__clockSet) return; const kept = []; this.postMessage = (...all) => (window.__clockSet ? Real.prototype.postMessage.apply(this, all) : void kept.push(all)); const go = setInterval(() => { if (!window.__clockSet) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10); setTimeout(() => (window.__clockSet = true), 10_000); } };
  }, [by !== 0, cycle]);
  const page = await context.newPage(); if (by !== 0) page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {}))); page.on('pageerror', (e) => errors.push(String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
  await page.goto(base + address, { waitUntil: 'load', timeout: 60_000 }); await page.waitForSelector('.backdrop-canvas', { timeout: 90_000 }).catch(async (e) => { const seen = await page.evaluate(() => document.body?.innerText.slice(0, 200) ?? null).catch(() => null); await browser.close(); site.kill(); throw new Error(`no sky in 90 s: ${errors.join(' | ') || 'the page reports no error'}; it says ${JSON.stringify(seen)} (${e.message.slice(0, 60)})`); });
  let own = null; for (let n = 0; n < 100 && own === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => globalThis.__gas !== undefined).catch(() => false)) own = w; if (own === null) await nap(300); }
  const end = async () => { const failed = await page.evaluate(() => window.__failed ?? null).catch(() => null); if (failed !== null) errors.push(`the sky failed: ${failed}`); await browser.close(); if (host !== null) await host.close(); site.kill(); return errors; };
  if (own === null) { await end(); throw new Error('the sky never showed itself'); }
  return { page, errors, end, root: host === null ? null : host.process().pid, sky: (fn, arg) => own.evaluate(fn, arg) };
}
/** Into a galaxy, and to a gas world there: one with a moon, the first. (`k`, `p`.) */
async function toGas({ sky }) {
  for (let n = 0; n < 60; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 4 === 0) await sky((nth) => { const g = globalThis.__gas, lit = g.shines(); if (lit.length > 0) g.dive(lit[nth % lit.length]); }, n / 4); /* (Another each time, and only one that shines now and for a while yet: in a galaxy that never lit, all is rightly black.) */ await nap(500); }
  // (Only one that is there: its sun shines now. Flown to before its sun is born, or after, all hands answer over an empty sky: 2 January 2027, cycle 689.)
  const at = await sky(() => { const { state, gas, sun } = globalThis.__gas, list = state.galaxy.systems, seen = {}; for (const moons of [1, 0]) for (let k = 0; k < list.length; k += 1) for (let p = 0; p < list[k].planets.length; p += 1) { const one = list[k].planets[p]; if (one.moons.length < moons || gas(k, p) === null) continue; const how = one.gone || one.lost ? 'gone' : String(sun(k)); seen[how] = (seen[how] ?? 0) + 1; if (how !== 'shining') { seen.first ??= [k, p, how]; continue; } globalThis.__gas.go(k, p); return { k, p, moons: one.moons.length, ring: !!one.ring, seen }; } return { none: true, seen }; });
  console.log('gas world', JSON.stringify(at)); if (at.none) throw new Error('no gas world under a shining sun here');
  for (let n = 0; n < 60 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); n += 1) await nap(500);
  return at;
}
/** Where one is: zoom, height under or over the tops in radii, way of looking, what the corner says. */
const where = async ({ sky, page }) => ({ ...(await sky(() => { const g = globalThis.__gas.state.galaxy, v = g.visit; return { rung: globalThis.__gas.state.rung, planet: v?.planet ?? null, system: v?.system ?? null, zoom: v?.zoom ?? null, shown: v?.shown ?? null, under: v?.under ?? null, yaw: v?.yaw ?? null, pitch: v?.pitch ?? null, storms: g.storms.rings.length, riding: g.storms.ride?.storm.name ?? null }; })), words: await page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.closest('div.cyclical-readout')?.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 300) ?? null), drawn: await page.evaluate(() => window.__drawn ?? 0) });
module.exports = { open, toGas, where, nap };
