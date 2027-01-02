// THE PAGE ITSELF OPENED ONCE WITH THE SWITCH ON: its windows, its wheel, its mouse, by a real mouse in Chromium. Stills to look at, and what each hand did, each with what it must do.
//   node Temp/gas-way/page-drive.cjs <the copy built.cjs made> <out folder> [the minute of the hour, 24]      (Its planted fault is minute 25.5: the galaxy is young then and this world not born, so the hands all answer over an empty sky.)
'use strict';
setTimeout(() => process.exit(3), 175_000).unref();
const fs = require('node:fs'), path = require('node:path'), { open, toGas, where, nap } = require('./page-open.cjs'), [folder, out, minute = '24'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const it = await open(folder, { address: '/forum?arcade=1&gas=1', minute: +minute }), { page, sky } = it, said = [], [cx, cy] = [960, 470];
  let shots = 0; const shot = async (name) => { await page.screenshot({ path: path.join(out, `${String(shots += 1).padStart(2, '0')}-${name}.png`) }); }, tell = (ok, what) => { said.push(ok); console.log(`${ok ? 'ok ' : 'RED'} ${what}`); };
  /** How much of the open picture (left of the arcade, over the corner's words) is black: an empty sky is nearly all of it. */
  const black = async () => { const { data, info } = await require('sharp')(await page.screenshot()).extract({ left: 0, top: 80, width: 1300, height: 680 }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let n = 0; for (let i = 0; i < data.length; i += info.channels) if (data[i] + data[i + 1] + data[i + 2] < 40) n += 1; return (n * info.channels) / data.length; };
  const hidden = (on) => page.evaluate((h) => { if (h) document.documentElement.setAttribute('data-site-hidden', 'on'); else document.documentElement.removeAttribute('data-site-hidden'); }, on);
  const bare = async () => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e === null ? 'nothing' : `${e.tagName}.${String(e.className).slice(0, 60)}`; }, [cx, cy]);
  await nap(3000); await shot('first');
  const at = await toGas(it); console.log('to the gas world', JSON.stringify(at));
  for (let n = 0; n < 60; n += 1) { if (await sky(({ k, p }) => { const g = globalThis.__gas.state.galaxy; return g.visit?.planet === p && g.storms !== undefined && (void k, true); }, at)) break; await nap(300); }
  await sky(() => void (globalThis.__gas.state.galaxy.visit.zoom = 0.6)); await nap(12_000);
  await shot('with-its-windows'); let a = await where(it); console.log(JSON.stringify(a));
  // 1. Over a window the wheel is the window's own.
  const win = await page.evaluate(() => { const list = [...document.querySelectorAll('[role="dialog"], [data-window], .desk-window, section')].map((e) => ({ r: e.getBoundingClientRect(), n: `${e.tagName}.${String(e.className).slice(0, 50)} ${(e.getAttribute('aria-label') ?? '').slice(0, 30)}` })).filter((o) => o.r.width > 200 && o.r.height > 120 && o.r.width < 1800); return list.slice(0, 8).map((o) => ({ x: o.r.x, y: o.r.y, w: o.r.width, h: o.r.height, n: o.n })); });
  console.log('windows', JSON.stringify(win));
  if (win.length > 0) { const o = win[0]; await page.mouse.move(o.x + o.w / 2, o.y + o.h / 2); for (let n = 0; n < 4; n += 1) { await page.mouse.wheel(0, -100); await nap(120); } await nap(600); const b = await where(it); tell(b.zoom === a.zoom, `the wheel over a window leaves the world where it is (${a.zoom} then ${b.zoom})`); }
  else tell(false, 'no window was found on the page');
  // 2. The wheel, down among the clouds and to the end; with the site put aside, as its own key does.
  await hidden(true); await nap(400); await page.mouse.move(cx, cy); console.log('under the mouse:', await bare());
  const drawn0 = (await where(it)).drawn, t0 = Date.now(); let deepest = 9, last = null; const marks = [0.05, 0.004, 0, -0.002, -0.005];
  for (let n = 0; n < 60; n += 1) { await page.mouse.wheel(0, -100); await nap(260); const b = await where(it); if (b.under !== null) deepest = Math.min(deepest, b.under); while (marks.length > 0 && b.under !== null && b.under < marks[0]) { marks.shift(); await nap(900); const c = await where(it); await shot(`down-${c.under.toFixed(4)}`); if (c.under < 0.001 && c.under > -0.004) { const b2 = await black(); tell(b2 < 0.3, `there are clouds round one at ${c.under.toFixed(4)} (${(b2 * 100).toFixed(0)} % of the picture is black)`); } console.log('  ', c.under.toFixed(5), '|', c.words); } if (last !== null && b.zoom === last) break; last = b.zoom; }
  tell(deepest < -0.0055, `the wheel goes down to where the light ends (${deepest.toFixed(5)} radii)`);
  let b = await where(it); tell(/KM|BAR/i.test(b.words ?? ''), `the corner says where one is: ${b.words}`);
  console.log(`   ${((b.drawn - drawn0) / ((Date.now() - t0) / 1000)).toFixed(0)} pictures a second on the way down (here the browser has no card)`);
  // 3. Up among the clouds a drag looks round; let go, it stays within the sky.
  for (let n = 0; n < 14 && ((await where(it)).under ?? 1) < -0.0012; n += 1) { await page.mouse.wheel(0, 100); await nap(260); }
  await nap(1200); a = await where(it); await page.mouse.move(cx, cy); await page.mouse.down(); for (let n = 1; n <= 20; n += 1) { await page.mouse.move(cx + n * 14, cy + n * 3); await nap(25); } await shot('while-dragged'); await page.mouse.up(); await nap(900); b = await where(it); await shot('dragged');
  tell(Math.abs(b.yaw - a.yaw) > 0.0001 && b.planet === a.planet, `a drag turns the view (yaw ${a.yaw.toFixed(4)} to ${b.yaw.toFixed(4)}), still at the same world`);
  // 4. The windows come back over the clouds, and one can be carried.
  await hidden(false); await nap(900); await shot('windows-over-the-clouds');
  // 5. Out again to the whole ball: a click where a storm is rides it, by its name.
  await hidden(true); await nap(300); await page.mouse.move(cx, cy); for (let n = 0; n < 60 && (await where(it)).zoom < 0.5; n += 1) { await page.mouse.wheel(0, 100); await nap(200); } await nap(2500); b = await where(it); await shot('out-again');
  tell(b.zoom >= 0.5 && b.planet === at.p && b.system === at.k, `the wheel comes out to the whole ball of the same world (zoom ${b.zoom.toFixed(2)})`);
  // (Turned by the mouse till a storm is on this side.)
  for (let n = 0; n < 8 && !(await sky(() => globalThis.__gas.state.galaxy.storms.rings.length > 0)); n += 1) { await page.mouse.move(cx - 150, cy); await page.mouse.down(); for (let i = 1; i <= 12; i += 1) { await page.mouse.move(cx - 150 + i * 20, cy); await nap(20); } await page.mouse.up(); await nap(700); }
  // (The world turns once a second or so, and a storm by its edge is gone before the mouse is there: the one nearest the ball's middle, under no window, its place asked for right before the click; a few tries.)
  const cell = await page.evaluate(() => { const c = document.querySelector('.backdrop-canvas').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height }; }); let tried = [];
  for (let n = 0; n < 12 && tried.length < 5 && b.riding === null; n += 1) {
    // (How large a dot is: a slow page makes them a size larger.)
    const size = cell.w / (await sky(() => globalThis.__gas.state.galaxy.w));
    if (n === 0) console.log(`   a dot is ${size.toFixed(2)} pixels`);
    const rings = await sky(([mx, my]) => globalThis.__gas.state.galaxy.storms.rings.map((s) => ({ x: s.x, y: s.y, name: s.storm.name })).sort((p, q) => Math.hypot(p.x - mx, p.y - my) - Math.hypot(q.x - mx, q.y - my)), [cell.w / size / 2, cell.h / size / 2]), ring = rings[0];
    if (ring === undefined) { await nap(400); continue; }
    const [x, y] = [cell.x + (ring.x + 0.5) * size, cell.y + (ring.y + 0.5) * size], free = await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('section, [role="dialog"], button, a') === null, [x, y]);
    if (!free) { await nap(300); continue; }
    await page.mouse.click(x, y); tried.push(ring.name); await nap(1500); b = await where(it);
  }
  if (tried.length > 0) { await shot('a-storm-ridden'); tell(tried.includes(b.riding), `a click on a storm rides it (${b.riding}; clicked ${tried.join(', ')})`); } else console.log('   no storm in the open on this side now: its click not tried');
  // 6. And away: Escape or the wheel out leaves the world, to its sun's others.
  for (let n = 0; n < 40 && (await where(it)).planet === at.p; n += 1) { await page.mouse.wheel(0, 100); await nap(200); } await nap(1500); b = await where(it); await shot('left'); tell(b.planet !== at.p, `the wheel out leaves the world (planet ${b.planet}, ${b.rung})`);
  const errors = await it.end(); tell(errors.length === 0, `${errors.length} errors on the page${errors.length ? `: ${errors.slice(0, 5).join(' || ')}` : ''}`);
  console.log(said.every(Boolean) ? 'ok: all of it' : `RED ${said.filter((v) => !v).length}`); process.exit(said.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
