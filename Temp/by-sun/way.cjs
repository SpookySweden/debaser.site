// THE WAY TO A RED SUN, walked as a hand walks it in the real page (?bysun=1): the wheel, the panel's own keys and the list of worlds, nothing else. Into a galaxy by the wheel, WORLDS on, NEAREST SUN, NEXT till the list says RED STAR, one of its worlds pressed, down by the wheel.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/by-sun/way.cjs <copy> <folder> [minute 24] [cycle 60]
'use strict';
const fs = require('node:fs'), path = require('node:path'), { open } = require('../gas-way/page-open.cjs'), [folder, to, minute = '24', cycle = '60'] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 800];
fs.mkdirSync(to, { recursive: true });
(async () => {
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: +minute, cycle: +cycle, address: '/forum?bysun=1' }), { page, sky } = it, began = Date.now(), steps = [], shot = (n) => page.screenshot({ path: path.join(to, `${n}.png`) }), step = (t) => { steps.push(t); console.log(`STEP ${((Date.now() - began) / 1000).toFixed(0)} s: ${t}`); };
  const text = () => page.evaluate(() => document.body.innerText), rung = () => sky(() => globalThis.__gas.state.rung), key = async (words, within = null) => { const b = (within === null ? page.locator('button') : page.getByRole('group', { name: within, exact: true }).locator('button')).filter({ hasText: words }).first(); if (await b.count() === 0) return false; return b.click({ timeout: 5000 }).then(() => true, (e) => `seen but not to be pressed: ${e.message.slice(0, 90)}`); };
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await nap(1500); await shot('0-begins');
  const isOpen = async () => (await page.getByRole('group', { name: 'WORLDS', exact: true }).count()) > 0;
  const panel = async () => { if (!(await isOpen())) { await page.mouse.click(70, 20); await nap(900); } };
  const shut = async () => { for (let n = 0; n < 3 && (await isOpen()); n += 1) { await page.mouse.click(1248, 26); await nap(800); } return !(await isOpen()); };
  // First the list: WORLDS on, and the panel shut again.
  await panel(); step(`WORLDS [ ON ]: ${await key(/\[\s*ON\s*\]/, 'WORLDS')}`); step(`the panel is shut: ${await shut()}`);
  // Into a galaxy: the wheel over a bright patch of the web, as one sees them; where that ends between galaxies, out again and over another.
  /** The brightest patches of the sky in the picture: 48 by 48 points each, clear of the corner, the bar and the scale. */
  const patches = async () => { const { data, info } = await require('sharp')(await page.screenshot()).raw().toBuffer({ resolveWithObject: true }), out = []; for (let y = 48; y + 48 < 500; y += 24) for (let x = 48; x + 48 < 1120; x += 24) { let sum = 0; for (let b = 0; b < 48; b += 4) for (let a = 0; a < 48; a += 4) { const q = ((y + b) * info.width + x + a) * info.channels; sum += data[q] + data[q + 1] + data[q + 2]; } out.push({ x: x + 24, y: y + 24, sum }); } out.sort((a, b) => b.sum - a.sum); const far = []; for (const o of out) if (far.every((f) => Math.hypot(f.x - o.x, f.y - o.y) > 130)) far.push(o); return far.slice(0, 6); };
  const spots = await patches(); let rolls = 0, tried = 0;
  for (const { x, y } of spots) { tried += 1; await page.mouse.move(x, y); for (rolls = 0; rolls < 60 && (await rung()) !== 'galaxy'; rolls += 1) { await page.mouse.wheel(0, -100); await nap(200); } if ((await rung()) === 'galaxy') break; for (let n = 0; n < 70; n += 1) { await page.mouse.wheel(0, 100); await nap(60); } await nap(1500); }
  step(`rolled in over a bright patch of the web, the ${tried}. one, ${rolls} rolls: ${await rung()}`);
  // ...and on, till one is among its suns.
  let more = 0; for (; more < 14 && (await rung()) === 'galaxy'; more += 1) { await page.mouse.wheel(0, -100); await nap(260); } step(`${more} rolls more: ${await rung()}; the corner says ${/(?:GALAXY|BETWEEN SUNS|SYSTEM|PLANET|SUN)\b/.exec((await text()).match(/CYCLICAL OMEGA · CYCLE.*/)?.[0].split('·').pop() ?? '')?.[0] ?? '-'}`); await nap(2500); await shot('1-galaxy');
  await panel(); const names = await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), a: b.getAttribute('aria-label') ?? '' })).filter((b) => /WORLDS|NEAREST|NEXT|SUN/.test(b.t + b.a)).map((b) => `${b.t} (${b.a.slice(0, 50)})`).slice(0, 30)); console.log('KEYS', JSON.stringify(names)); await shot('2-panel');
  step(`NEAREST SUN: ${await key(/NEAREST SUN/)}`);
  const sunNow = async () => (/^.*(?:(?:SWOLLEN )?(?:RED|ORANGE|PALE YELLOW|YELLOW|WHITE|BLUE) STAR|WHITE DWARF|A SUN THAT HAS GONE OUT).*$/m.exec(await text()) ?? ['-'])[0].trim().slice(0, 80);
  const arrived = async (body) => { for (let i = 0; i < 50; i += 1) { await nap(500); if (await sky((b) => { const v = globalThis.__gas.state.galaxy?.visit; return v !== null && v !== undefined && v.arrive >= 1 && (!b || v.planet >= 0); }, body)) return true; } return false; };
  /** What the sky itself knows of the world one is at: its kind, by what light its inks are, and whether one is down on it. */
  const here = () => sky(() => { const g = globalThis.__gas.state.galaxy, v = g?.visit, w = v && v.planet >= 0 ? g.terrain.worlds.get(`${v.system}:${v.planet}:-1`) : null, made = w ? g.terrain.seen.get(w.key)?.made : undefined, last = made === undefined ? '' : made.slice(made.lastIndexOf(':') + 1); return { kind: w?.kind ?? null, water: w?.water ?? null, inks: last === '' ? null : Number(last), near: !!v?.terrain, lh: v?.terrain?.c?.lh ?? null }; });
  const cardsNow = () => page.evaluate(() => [...document.querySelectorAll('button, [role="button"]')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter((t) => / OUT\b/.test(t) && !/BACK OUT/.test(t)));
  // From sun to sun; at each red one its worlds pressed in the list, the panel shut, till one of them has plants.
  let end = null, suns = 0, reds = 0, pressed = 0; const limit = Date.now() + 480_000;
  for (; end === null && suns < 24 && Date.now() < limit; suns += 1) {
    if (suns > 0) { await panel(); await key(/\[\s*NEXT\s*\]/); }
    await arrived(false); await nap(1500); if ((await rung()) !== 'galaxy') { step(`slipped out to the ${await rung()}`); break; }
    const sun = await sunNow(); step(`${suns === 0 ? 'there' : `NEXT, ${suns}`}: ${sun}`); if (!/RED STAR/.test(sun) || /SWOLLEN/.test(sun)) continue;
    reds += 1; if (!(await shut())) { step('the panel does not shut'); break; } if (reds === 1) await shot('3-red-sun');
    const cards = await cardsNow(); console.log('CARDS', JSON.stringify(cards));
    for (const card of cards.filter((t) => !/GAS GIANT|LOOSE/.test(t)).slice(0, 4)) {
      const went = await page.getByRole('button').filter({ hasText: card.split(' ').slice(0, 2).join(' ') }).first().click({ timeout: 5000 }).then(() => true, (e) => { console.log('card', e.message.slice(0, 120)); return false; }); if (!went) continue;
      pressed += 1; await arrived(true); let w = await here(); for (let i = 0; i < 40 && w.inks === null; i += 1) { await nap(500); w = await here(); } step(`pressed ${card}: ${JSON.stringify(w)}`);
      if (pressed === 1) await shot('4-first-world'); if (w.kind === 'temperate' && w.water > 0.03) { end = { card, sun }; break; }
    }
  }
  step(`${suns} suns, ${reds} red ones, ${pressed} worlds pressed; ${end === null ? 'none with plants' : `plants on ${end.card}`}`);
  let low = null; if (end !== null) { await nap(4000); await shot('5-world'); await page.mouse.move(WIDE / 2, TALL * 0.4); for (let i = 0; i < 80; i += 1) { await page.mouse.wheel(0, -100); await nap(140); } await nap(4000); low = { ...(await here()), open: await isOpen() }; await shot('6-ground'); step(`down by the wheel: ${JSON.stringify(low)}`); }
  const errors = await it.end(); for (const e of errors) console.log(`RED ${e}`); const ok = end !== null && low !== null && low.near && !low.open && low.kind === 'temperate' && low.inks !== null && low.inks < 0.17 && errors.length === 0; console.log(ok ? 'THE WAY LEADS THERE' : 'the way does not lead there yet'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
