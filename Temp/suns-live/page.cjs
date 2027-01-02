/* eslint-disable */
/**
 * THE SUNS IN THE REAL PAGE: a copy built by page.sh, opened in Chromium at `/forum?suns=1` and at `/forum`. One spiral galaxy: to a sun, the wheel out till the whole web is back, in again, and the view turned by hand some hundreds of light-years off.
 *   node -r ./Temp/worlds-let-go/chrome.cjs Temp/suns-live/page.cjs <copy> <folder> <minute of the hour: 20 young, 29 middle-aged, 43 old>
 * Asks: with the address there are suns on the way out and while the view turns, and none when it is over; without it never one; no error either time.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { open, nap } = require('../gas-way/page-open.cjs'), [folder, to, minute = '29'] = process.argv.slice(2), [WIDE, TALL] = [1280, 720];
fs.mkdirSync(to, { recursive: true }); let red = 0; const say = (ok, w) => { console.log(`${ok ? 'green' : 'RED'} ${w}`); if (!ok) red += 1; };
async function fly(name, address) {
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: Number(minute), address }), { page, sky } = it, told = [];
  const now = () => sky(() => { const s = globalThis.__gas.state, v = s.galaxy?.visit, c = s.galaxy?.camera; return { rung: s.rung, kind: s.galaxy?.portrait?.field?.kind ?? null, lit: s.galaxy?.systems?.length ?? 0, age: s.galaxy?.age ?? null, shown: v?.shown ?? null, arrive: v?.arrive ?? null, yaw: v?.yaw ?? null, ...globalThis.__suns() }; }), shot = (w) => page.screenshot({ path: path.join(to, `${minute}-${name}-${w}.png`) }), note = async (leg) => { const s = await now(); told.push({ leg, ...s }); return s; };
  try {
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
    let s = await now(); const dots = await sky(() => globalThis.__spirals(globalThis.__gas.state, 40)), good = (v) => v.rung === 'galaxy' && v.kind === 'spiral' && v.lit > 50 && v.age !== null && v.age > 0.05; for (const dot of dots) { await sky((d) => globalThis.__gas.dive(d), dot); for (let n = 0; n < 40 && (s = await now()).rung !== 'galaxy'; n += 1) await nap(250); await nap(600); s = await now(); if (good(s)) { console.log(`  ${name}: dot ${dot}, age ${s.age.toFixed(2)}, ${s.lit} of today's suns`); break; } }
    if (!good(s)) throw new Error(`no spiral galaxy found: ${JSON.stringify(s)}`);
    await nap(1500); await sky(() => { const all = globalThis.__gas.state.galaxy.systems.map((s, k) => ({ k, up: Math.abs(s.y) * 23, out: Math.hypot(s.x, s.z) * 23 })), inside = all.filter((s) => s.out > 12000 && s.out < 32000).sort((a, b) => a.up - b.up); /* (A sun in the disc: a stray one far over it has an empty sky, and truly.) */ globalThis.__gas.go((inside[3] ?? all[0]).k, -1); }); for (let n = 0; n < 80 && ((await now()).arrive ?? 0) < 1; n += 1) await nap(250); await nap(1500); await note('there'); await shot('1-there');
    // the way out, a roll at a time, till the web is back or ninety rolls
    let most = 0, mid = null; for (let n = 0; n < 110; n += 1) { await page.mouse.wheel(0, 100); await nap(110); s = await note('out'); if (s.many > most) most = s.many; if (mid === null && s.ly > 500 && s.rung === 'galaxy') { mid = n; await nap(900); await note('held'); await shot('2-held-500ly'); } if (s.rung !== 'galaxy') break; }
    await nap(1500); await note('over'); await shot('3-out');
    // in again to the same galaxy, and the view turned by hand
    await sky(() => { const g = globalThis.__gas; if (g.state.rung !== 'galaxy') g.dive(g.state.dot); }); for (let n = 0; n < 80 && (await now()).rung !== 'galaxy'; n += 1) await nap(300); await nap(1500);
    await sky(() => { const all = globalThis.__gas.state.galaxy.systems.map((s, k) => ({ k, up: Math.abs(s.y) * 23, out: Math.hypot(s.x, s.z) * 23 })), inside = all.filter((s) => s.out > 12000 && s.out < 32000).sort((a, b) => a.up - b.up); /* (A sun in the disc: a stray one far over it has an empty sky, and truly.) */ globalThis.__gas.go((inside[3] ?? all[0]).k, -1); }); for (let n = 0; n < 80 && ((await now()).arrive ?? 0) < 1; n += 1) await nap(250);
    for (let n = 0; n < 60 && ((await now()).ly ?? 0) < 400; n += 1) { await page.mouse.wheel(0, 100); await nap(110); } await nap(1200); await note('before the turn'); await shot('4-before-turn');
    const [x, y] = [WIDE / 2, TALL / 2]; await page.mouse.move(x, y); await page.mouse.down(); for (let n = 1; n <= 24; n += 1) { await page.mouse.move(x + n * 14, y + n * 2); await nap(60); await note('turning'); if (n === 12) await shot('5-turning'); } await page.mouse.up(); await nap(900); await note('turned'); await shot('6-turned');
  } catch (e) { it.errors.push(`the flight: ${String(e).slice(0, 300)}`); await shot('x').catch(() => {}); }
  const drawn = await page.evaluate(() => window.__drawn).catch(() => 0), errors = await it.end(); return { name, told, errors, drawn };
}
(async () => {
  for (const [name, address] of [['suns', '/forum?suns=1'], ['plain', '/forum?suns=0']]) {
    const r = await fly(name, address), of = (leg) => r.told.filter((s) => s.leg === leg), top = (l, k) => Math.max(0, ...l.map((s) => s[k])), out = of('out'), turn = of('turning');
    console.log(`PAGE ${minute} ${name}: ${r.drawn} pictures; ${['there', 'held', 'over', 'before the turn', 'turned'].map((l) => { const s = of(l)[0]; return s ? `${l} ${s.many} suns (${s.rung}, ${s.ly === null ? '-' : Math.round(s.ly)} ly)` : `${l}: never`; }).join('; ')}; on the way out at most ${top(out, 'many')} suns, ${top(out, 'lines')} lines at once; while turning ${Math.min(...turn.map((s) => s.many))} to ${top(turn, 'many')} suns, at most ${top(turn, 'lines')} lines, the view from ${turn[0]?.yaw?.toFixed(2)} to ${turn.at(-1)?.yaw?.toFixed(2)}`);
    for (const e of r.errors) console.log(`  ${e}`);
    say(r.errors.length === 0, `${name}: no error`);
    if (name === 'suns') { say(r.told.every((s) => s.on), 'suns: the switch is on in this tab'); say(top(out, 'many') > 300, 'suns: there are suns on the way out'); say((of('over')[0]?.many ?? 1) === 0 || of('over')[0].rung !== 'galaxy', 'suns: over the galaxy the way out ends'); say(turn.length > 20 && Math.min(...turn.map((s) => s.many)) > 0.5 * Math.min(of('before the turn')[0]?.many ?? 1e9, of('turned')[0]?.many ?? 1e9) && Math.abs(turn.at(-1).yaw - turn[0].yaw) > 0.2, 'suns: the view turns, and the sky does not empty'); }
    else say(r.told.length > 50 && r.told.every((s) => s.on === false && s.many === 0), `plain: ?suns=0, never a sun of these (looked ${r.told.length} times)`);
  }
  console.log(red === 0 ? 'THE PAGE FLIES' : `${red} RED`); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
