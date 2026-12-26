/**
 * THE DARKEST STRETCH (feedback of 25 December, 18:09Z): from a galaxy seen whole to its sun, by the wheel in the built page, a still for every roll once the page has come to rest, with any set of the switches on.
 *   node Temp/the-sky/memory.cjs build <throwaway copy>      node Temp/the-sky/memory.cjs serve <copy> <port>
 *   node Temp/the-sky/stretch.cjs <port> <out folder> --age young|grown|old|small --on arms,near,cloud,... [--k the sun's number] [--wait 700] [--back]
 * Says for each roll: how far off the sun is (light-years of a galaxy 100,000 wide), the light over the page's own ground (mean of 255) and its share of the roll before, the cells lit, and those an eye sees (brighter than 24 of 255; the bar: 3 in 100), how much each hand has (the galaxy's
 * own drawing, the near ways' band and seam), and which way one looks (degrees under the disc's plane) from how high over it (light-years).
 */
const fs = require('node:fs'), path = require('node:path');
const { openPage, sleep } = require('./memory.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [port, out] = [Number(process.argv[2]), path.resolve(process.argv[3])], on = arg('--on', '').split(',').filter(Boolean), age = arg('--age', 'grown'), wait = Number(arg('--wait', 700));
const AGES = { young: [0.3, ['young', 'burning']], grown: [0.4, ['burning']], old: [0.485, ['fading']], small: [0.42, ['burning', 'young'], 'dwarf'] };
(async () => {
  const sharp = require('sharp'), [F, stages, kind = 'spiral'] = AGES[age];
  const P = await openPage(port, on, F), { page, inside, look, inGalaxy, settle, roll, point, W, H } = P;
  fs.mkdirSync(out, { recursive: true });
  // (THE WAYS' own hand that takes the sky's cells, word for word.)
  const ways = fs.readFileSync(path.join(__dirname, 'ways-ride.cjs'), 'utf8'), at = ways.indexOf('  const grab = async () => {');
  const grab = new Function('page', 'W', 'H', `${ways.slice(at, ways.indexOf('\n', at))}\nreturn grab;`)(page, W, H);
  await inside(() => { self.__askDots = true; });
  for (let n = 0; n < 40 && (await inside(() => self.__dots === undefined)); n += 1) await sleep(500);
  const dots = await inside(() => self.__dots ?? []), middle = (d) => Math.hypot(d.x - W / 2, (d.y - H / 2) * 1.6);
  const want = dots.filter((d) => d.kind === kind && stages.includes(d.stage) && d.swallow > F + 0.12 && d.x > 60 && d.x < W - 60 && d.y > 40 && d.y < H - 40).sort((a, b) => stages.indexOf(a.stage) - stages.indexOf(b.stage) || middle(a) - middle(b))[Number(arg('--galaxy', 0))];
  await inside((i) => { self.__want = i; }, want.i);
  await sleep(300);
  for (let n = 0; n < 90 && !(await inGalaxy()); n += 1) { await point((await look()).map); await roll('in'); }
  if (!(await inGalaxy())) throw new Error('the wheel never went in');
  await sleep(3000);
  await inside(() => { self.__askSuns = true; });
  await sleep(1200);
  const seen = (s) => s.ahead > 0 && s.x > 30 && s.x < W - 30 && s.y > 15 && s.y < H - 15, central = (s) => Math.hypot(s.x - W / 2, s.y - H / 2);
  const all = await inside(() => self.__suns ?? []), suns = all.filter((s) => !s.gone && seen(s) && s.sun?.state === 'shining' && s.worlds.length > 0).sort((a, b) => central(a) - central(b)), sun = arg('--k', null) === null ? suns[Number(arg('--sun', 0))] : all.find((s) => s.k === Number(arg('--k')));
  console.log(`${age}, ${on.join('+') || 'off'}: galaxy ${want.i} (${want.stage}), sun ${sun.k}, ${JSON.stringify(sun.at.map(Math.round))}`);
  await inside((k) => { self.__wantSun = k; }, sun.k);
  const rows = [];
  const shoot = async (way) => {
    await sleep(wait);
    const px = await grab(), { sky } = await look(), s = (await inside(() => self.__seam)) ?? {}, tally = new Map();
    for (let i = 0; i < px.length; i += 4) { const c = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; tally.set(c, (tally.get(c) ?? 0) + 1); }
    // (The page's own ground is the darkest colour with many cells in it: what is over it is light.)
    const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b, ground = Math.min(...[...tally].filter(([, n]) => n > 2000).map(([c]) => lum(c >> 16, (c >> 8) & 255, c & 255)));
    let [light, lit, seen24] = [0, 0, 0];
    for (let i = 0; i < px.length; i += 4) { const l = Math.max(0, lum(px[i], px[i + 1], px[i + 2]) - ground); light += l; if (l > 4) lit += 1; if (l + ground > 24) seen24 += 1; }
    const was = rows.at(-1), n = W * H, ly = (v) => Math.round((v / (s.r ?? 1)) * 50_000);
    const row = { n: rows.length, way, off: ly(sky?.sun?.off ?? 0), light: light / n, lit: (100 * lit) / n, bright: (100 * seen24) / n, kept: was === undefined ? null : light / n / Math.max(1e-6, was.light), galaxy: s.hearth, band: s.band, seam: s.seam, high: ly(s.y ?? 0), down: (-Math.asin(s.down ?? 0) * 180) / Math.PI, shown: sky?.visit?.shown, ground, file: `${String(rows.length).padStart(3, '0')}.webp` };
    rows.push(row);
    await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 95 }).toFile(path.join(out, row.file));
    const f = (v, d = 2) => (v === undefined || v === null ? '-' : v.toFixed(d));
    console.log(`${row.n} ${way} | off ${row.off} | light ${f(row.light, 1)} kept ${f(row.kept)} lit ${f(row.lit, 0)} bright ${f(row.bright, 1)} | galaxy ${f(row.galaxy)} band ${f(row.band)} seam ${f(row.seam)} | high ${row.high} down ${f(row.down, 0)}`);
    fs.writeFileSync(path.join(out, 'rows.json'), JSON.stringify({ age, on, galaxy: want, sun, errors: P.errors, rows }, null, 1));
  };
  await shoot('whole');
  for (let n = 0; n < 70; n += 1) {
    const { sky } = await look(), v = sky?.visit;
    if (v && v.system === sun.k && v.shown < 1.05) break;
    if (!v || v.system !== sun.k || v.shown > 3) await point(sky?.sun);
    await roll('in'); await shoot('in');
  }
  if (process.argv.includes('--back')) for (let n = 0; n < 70 && (await inGalaxy()); n += 1) { await roll('out'); if (await inGalaxy()) await shoot('out'); }
  await settle();
  for (const e of P.errors) console.log('the page said:', e.slice(0, 300));
  await P.shut();
  console.log('ok'); process.exit(0);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
