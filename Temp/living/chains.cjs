// Do the chains hold? One valley, its years; then for each link that the book claims, the same valley and sky from just before with that link cut. ROUND_WORLD=... node Temp/living/chains.cjs 5/f/i/j [years]
const B = require('./lib.cjs');
/** A valley as it stands, to go on from twice. (Its land and ways are shared: nobody writes them.) */
function copy(m) { const o = { ...m }; for (const [k, v] of Object.entries(m)) { if (k === 'P' || k === 'F' || k === 'L' || k === 'sky') continue; if (ArrayBuffer.isView(v)) o[k] = v.slice(); else if (Array.isArray(v)) o[k] = v.map((e) => (ArrayBuffer.isView(e) ? e.slice() : e !== null && typeof e === 'object' ? { ...e } : e)); else if (v !== null && typeof v === 'object') o[k] = { ...v }; } return o; }
const when = (d, spin) => `y${Math.floor(d / 365) - spin}d${d % 365}`;
async function chains(name, years) {
  const V = B.code(), { P, of } = await B.place(name), m = V.mapsOf(P, B.DATA, of), spin = V.LIVE.years, kept = []; const out = { name, world: process.env.ROUND_WORLD, black: [], pasture: [], m, V, spin };
  for (let y = 0; y < years + spin; y += 1) { kept.push(copy(m)); for (let d = 0; d < 365; d += 1) V.nextDay(m); }
  const from = (day) => copy(kept[Math.floor(day / 365)]), on = (c, to) => { while (c.day < to) V.nextDay(c); return c; };
  /* 1. THE BLACK SLOPE: the flood the book gives to a fire; that fire never lit: how high does the same brook run on the same day? */
  for (const l of m.book) { if (l.what !== 'flood' || l.day < spin * 365) continue; const why = l.because.filter(([, v]) => v >= 15).sort((a, b) => b[1] - a[1])[0]; if (!why || out.black.length >= 6) continue; const f = m.book[why[0]]; if (f.what !== 'fire') continue;
    const c = from(f.day); on(c, f.day); c.cut = { ...c.cut, fire: false }; c.fire.fill(0); on(c, l.day); V.nextDay(c); const line = c.book.find((q) => q.what === 'flood' && Math.abs(q.day - l.day) <= 2); out.black.push({ flood: when(l.day, spin), at: l.at, size: l.size, times: l.says.times, black: l.says.black, fire: when(f.day, spin), burnt: f.size, dry: f.because.length > 0, without: { size: line ? line.size : 0, times: Math.round((c.peak[l.at] * 100) / c.usual[l.at]) } }); }
  /* 2. THE PASTURE THAT SAVES: a fire the book says ended at eaten grass; the herds away for the year before it: how far does the same lightning's fire go? */
  for (const l of m.book) { if (l.what !== 'fire' || l.day < spin * 365 || l.says.eaten < 8 || l.size < 80 || out.pasture.length >= 6) continue;
    const c = on(from(l.day - 365), l.day - 365); c.herds = []; on(c, l.day + 12); const q = c.book.find((e) => e.what === 'fire' && e.day === l.day && e.at === l.at); out.pasture.push({ fire: when(l.day, spin), at: l.at, size: l.size, wood: l.says.wood, eaten: l.says.eaten, herd: l.says.herd, without: q ? { size: q.size, wood: q.says.wood } : null }); }
  return out;
}
module.exports = { chains, copy, when };
if (require.main === module) (async () => { const t = Date.now(), r = await chains(process.argv[2], +(process.argv[3] ?? 20)), n = (w) => r.m.book.filter((l) => l.what === w && l.day >= r.spin * 365).length; console.log('PLACE', r.world, r.name, 'fires', n('fire'), 'floods', n('flood'), 'dry', n('dry'), 'hunger', n('hunger'), 'herds', r.m.herds.map((h) => h.many).join(' ')); for (const b of r.black) console.log('CHAIN black', JSON.stringify(b)); for (const b of r.pasture) console.log('CHAIN pasture', JSON.stringify(b)); console.log('WATER', B.water(r.m), 'PRINT', B.print(r.m), ((Date.now() - t) / 1000).toFixed(0), 's'); })().catch((e) => { console.error(e); process.exit(1); });
