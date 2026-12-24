// THE NEW GROUND, piece E: E.md part 6, each with its planted fault. Under half a minute, four at once.
//   node Temp/new-ground/hour-law.cjs
// noon: over 25 degrees, one sun of any heat: every ink within 3% of the day's in red and green, 6% in blue.          Planted: the air counted whole, not what there is over one.
// no shadow without a light: 3 degrees after sunset, no moon: a slope that faced the sun and one turned from it have the same ink; and 3 before it hardly another.   Planted: the shadows' strength left out.
// the moon's shadows are strong: lit against shadow at least twice the light; and in the picture they lie by where the MOON is.    Planted: its map taken from the sun.
// nothing jumps: a sun going from 20 degrees over the horizon to 14 under it in 200 pictures, under its true sky: no ink of land moves more than 6 of 255 in one.   Planted: the land goes over at one height.
// the river can be read: water at least 1.5 against open grass once the land is in the light that is left.       Planted: its floor left out.
// two: under two suns one hill has two colours: the other sun gone to the other side, a tenth of the land at least is in another light.      Planted: the other sun without a map of its own.
// table: under 201 suns, off the table the ground is drawn by: fresh water at least 1.6 from all that lives, and snow the lightest but for salt.      Planted: one lightness of water for all.
// plain: the plain of D3's second fall: how many separate waters a column of the picture crosses, all of them together over its columns.      Planted: every thread of the grid's water drawn again.
// sky: the day sky's hue goes by the sun: warm under a red one, blue under ours.      Planted: one day air for all.
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const H = 'ground-hour.ts', N = 'ground-net.ts';
const PLANTS = {
  noon: [[H, '(Math.max(0, up) + 0.025) - 1)', '(Math.max(0, up) + 0.025) - 0)'], [H, 'const noon = smooth((up - RED_FROM) / (NOON - RED_FROM));', 'const noon = 0;']],
  shadow: [[H, 'shadow: shadowBy(up), gone: duskLand(up)', 'shadow: 1 + 0 * shadowBy(up), gone: duskLand(up)']],
  moon: [[N, 'L = lamp === null ? V : { Px: lamp.x, Py: lamp.y, Pz: lamp.z };', 'L = V;'], [N, '  return lamp;\n}', '  return { x: V.Px, y: V.Py, z: V.Pz };\n}']],
  jumps: [[H, 'gone: duskLand(up)', 'gone: duskLand(up) > 0.5 ? 1 : 0']],
  two: [[N, '  if (s === undefined || s.lit < OTHER_LEAST) return null;', '  if (s !== null) return null;']],
  sky: [['atmosphere.ts', 'const blue = heat === undefined ?', 'const blue = heat !== null ?'], ['globe.ts', 'const paleBy = hours ?', 'const paleBy = hours === null ?']],
  table: [['ground-inks.ts', '  out.fresh = at(out.fresh, best);', '  out.fresh = at(out.fresh, 0.17 + 0 * best);']],
  plain: [['rivers.ts', 'const worn = net.world.hollows === true,', 'const worn = net.world.hollows === null,']],
  river: [[H, '0.0722 * B >= least)', '0.0722 * B >= least - 9)']],
};
if (isMainThread) {
  const only = process.argv[2], jobs = Object.keys(PLANTS).filter((j) => !only || j === only).flatMap((job) => [{ job }, { job, plant: true }]);
  let red = 0;
  const lane = () => new Promise((ok) => { const next = () => { const data = jobs.shift(); if (!data) return ok(); let m = { bad: !data.plant, say: 'BROKEN' }; new Worker(__filename, { workerData: data }).on('message', (x) => { m = x; }).on('error', (e) => { m = { bad: !data.plant, say: String(e.stack) }; }).on('exit', () => { const bad = data.plant ? !m.bad : m.bad; if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${data.job}${data.plant ? `, planted, ${m.bad ? 'seen' : 'NOT SEEN'}` : ''}: ${m.say}`); next(); }); }; next(); });
  Promise.all([lane(), lane(), lane(), lane()]).then(() => { console.log(red ? `${red} RED` : 'ALL OK'); process.exit(red ? 1 : 0); });
} else {
  const { load, fly } = require('../terrain-readable/lib.cjs'), { lights } = require('./hour.cjs'), { job, plant } = workerData;
  const L = load({ bare: true, plants: plant ? PLANTS[job] : [] }); L.PAPER.on = L.GROUND.on = true;
  const { HOUR: K, HUE_SUN: S, INKS } = L, of = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255], sin = (d) => Math.sin((d * Math.PI) / 180), px = (c) => (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0, Y = (c) => S.bright(of(c).map(S.lin)), con = (a, b) => (Math.max(Y(a), Y(b)) + 0.05) / (Math.min(Y(a), Y(b)) + 0.05);
  const frame = (heat, sky = null, lamp = null) => K.hourFrame({ suns: [{ heat, lit: 1, x: 0, y: 1, z: 0 }], depth: 0.55, sky, lamp }), dim = (c) => px(of(c).map((v) => (v * 0.5) | 0)), pale = (c) => px(of(c).map((v) => Math.min(255, v * 1.25) | 0));
  const HEATS = [0.03, 0.15, 0.4, 0.8], LAND = ['grass', 'broad', 'needle', 'sand', 'rock', 'snow', 'soil'], NIGHT = [26, 24, 40], MOON = { ink: px([168, 192, 240]), strength: 1, x: 0, y: 1, z: 0, lead: 1 };
  let worst = 0, at = '', low = 0;
  const most = (v, s) => { if (v > worst) { worst = v; at = s; } };
  if (job === 'noon') {
    let blue = 0;
    for (const h of HEATS) { frame(h); const T = INKS.litBy(h); for (const k of LAND) for (let d = 25; d <= 60; d += 1) { const a = of(px(T[k])), b = of(K.hourInk(px(T[k]), [px(T[k])], [K.stepOf(sin(d))], 0.6)); for (let i = 0; i < 2; i += 1) if (a[i] > 40) most(Math.abs(b[i] / a[i] - 1), `${k}, heat ${h}, ${d} degrees`); if (a[2] > 40) blue = Math.max(blue, Math.abs(b[2] / a[2] - 1)); } }
    parentPort.postMessage({ bad: worst > 0.03 || blue > 0.06, say: `at most ${(100 * worst).toFixed(1)}% in red and green (${at}; allowed 3), ${(100 * blue).toFixed(1)}% in blue (6)` });
  } else if (job === 'shadow') {
    for (const h of HEATS) { frame(h, NIGHT); const T = INKS.litBy(h), sides = (c, d) => { const s = [K.stepOf(sin(d))], a = of(K.hourInk(c, [pale(c)], s, 0.6)), b = of(K.hourInk(c, [dim(c)], s, 0.6)); return Math.max(...a.map((v, i) => Math.abs(v - b[i]))); }; for (const k of LAND) { const c = px(T[k]); most(sides(c, -3), `${k}, heat ${h}`); low = Math.max(low, sides(c, 3) / sides(c, 38)); } }
    parentPort.postMessage({ bad: worst > 0 || low > 0.15, say: `3 degrees after sunset the most between two sides of a hill: ${worst} of 255 (none allowed); 3 before it, ${(100 * low).toFixed(0)}% of noon's (at most 15)` });
  } else if (job === 'moon') {
    frame(0.4, NIGHT, MOON);
    const T = INKS.litBy(0.4); let least = 9;
    for (const k of LAND) { const c = px(T[k]), s = [K.stepOf(sin(-14))], light = (m) => Math.max(...K.leftOf(m)); void c; void s; least = Math.min(least, light(1) / light(0)); }
    // (...and in a picture: the moon to the left, then to the right: how much of the snow changes sides.)
    const shot = (side) => { let px1 = null, what = null; L.G.NOTED.on = true; const { heat, ...l } = lights(L, `-20/30;30/${side}/1`); fly(L, { kind: 'temperate', nth: 0, away: 1.012, W: 384, H: 216, clouds: false, path: 'drag', frames: 1, skip: 40, turn: [0, { sunHeat: heat }], ...l }, (f) => { px1 = f.px.slice(); what = L.NET.LAID.what.slice(0, px1.length); }); return { px1, what }; };
    const a = shot(-90), b = shot(90); let land = 0, other = 0; for (let i = 0; i < a.px1.length; i += 1) if (a.what[i] < 100 && b.what[i] < 100) { land += 1; if (con(a.px1[i], b.px1[i]) > 1.1) other += 1; }
    const share = (100 * other) / land; parentPort.postMessage({ bad: least < 2 || share < 10, say: `facing it ${least.toFixed(2)} times the light of its shadow (at least 2); the moon on the other side: ${share.toFixed(0)}% of the land in another light (at least 10)` });
  } else if (job === 'plain') {
    let crossed = 0; L.G.NOTED.on = true;
    fly(L, { kind: 'temperate', nth: 0, away: 1.02, W: 384, H: 216, clouds: false, path: 'drag', frames: 1, skip: 1, over: { g: [0.59008, -0.33056, 0.73657], t: [0.59135, -0.44416, -0.67308] } }, () => { const at = L.NET.LAID.what; for (let x = 0; x < 384; x += 1) for (let y = 1; y < 216; y += 1) if (at[y * 384 + x] === 100 && at[(y - 1) * 384 + x] !== 100 && at[(y - 1) * 384 + x] !== 255) crossed += 1; });
    const each = crossed / 384; parentPort.postMessage({ bad: each > 1.5, say: `waters a column of the picture crosses over the plain: ${each.toFixed(2)} (at most 1.5)` });
  } else if (job === 'table') {
    let least = 9, snow = 9;
    for (let n = 0; n <= 200; n += 1) { const T = INKS.litBy(n / 200); for (const k of ['grass', 'straw', 'moss', 'marsh', 'broad', 'needle']) { const c = con(px(T.fresh), px(T[k])); if (c < least) { least = c; at = `${k}, heat ${n / 200}`; } } for (const k of Object.keys(T)) if (k !== 'snow' && k !== 'salt') snow = Math.min(snow, (Y(px(T.snow)) + 0.05) / (Y(px(T[k])) + 0.05)); }
    parentPort.postMessage({ bad: least < 1.6 || snow < 1.02, say: `fresh water against what lives at least ${least.toFixed(2)} (1.6; ${at}); snow against the next lightest ${snow.toFixed(2)}` });
  } else if (job === 'two' || job === 'sky') {
    const shot = (hour) => { let px1 = null, what = null; L.G.NOTED.on = true; const { heat, ...l } = lights(L, hour); fly(L, { kind: 'temperate', nth: 0, away: 1.012, W: 384, H: 216, clouds: false, path: 'drag', frames: 1, skip: 40, turn: [0, { sunHeat: heat }], ...l }, (f) => { px1 = f.px.slice(); what = L.NET.LAID.what.slice(0, px1.length); }); return { px1, what }; };
    if (job === 'two') {
      const a = shot('25/60/1,25/-80/0.8/0.4'), b = shot('25/60/1,25/100/0.8/0.4'); let land = 0, other = 0;
      for (let i = 0; i < a.px1.length; i += 1) if (a.what[i] < 100 && b.what[i] < 100) { land += 1; if (con(a.px1[i], b.px1[i]) > 1.08) other += 1; }
      const share = (100 * other) / land; parentPort.postMessage({ bad: share < 10, say: `the other sun on the other side: ${share.toFixed(0)}% of the land in another light (at least 10)` });
    } else {
      const warm = (heat) => { const { px1 } = shot(`38/30@${heat}`); let r = 0, b = 0; for (let y = 30; y < 60; y += 1) for (let x = 0; x < 384; x += 1) { const c = of(px1[y * 384 + x]); r += c[0]; b += c[2]; } return r / b; }, red = warm(0.03), ours = warm(0.4);
      parentPort.postMessage({ bad: red < 1.1 || ours > 0.9, say: `red against blue in the sky at noon: under a red sun ${red.toFixed(2)} (over 1.1), under ours ${ours.toFixed(2)} (under 0.9)` });
    }
  } else {
    // The true sky, a picture at a time, small; the inks by the law in hand.
    const n = 200, hour = (k) => 20 - (34 * k) / (n - 1), from = {}; let least = 9, lowAt = '', dayLeast = 9, day = '';
    for (const heat of HEATS) {
      const l = lights(L, `20/30@${heat}`), T = INKS.litBy(heat); let was = null, wasDay = null;
      fly(L, { kind: 'temperate', nth: 0, away: 1.012, W: 96, H: 54, clouds: false, path: 'still', frames: n, turn: [0, { sunHeat: heat }], sunInk: l.sunInk, suns: (k, p) => lights(L, `${hour(Math.max(0, k))}/30@${heat}`).suns(0, p) }, (f) => {
        const s = [K.stepOf(sin(hour(f.n)))], now = LAND.map((k) => of(K.hourInk(px(T[k]), [px(T[k])], s, 0.6)));
        if (was) now.forEach((c, i) => most(Math.max(...c.map((v, j) => Math.abs(v - was[i][j]))), `${LAND[i]}, heat ${heat}, ${hour(f.n).toFixed(1)} degrees`));
        was = now;
        const g = K.hourInk(px(T.grass), [px(T.grass)], s, 0.6), w = px(T.fresh), out = [0, 0, 0], gone = K.byDay(w, [w], s, true), d = [...K.D3];
        if (gone > 0) { const p = f.probe; void p; K.mirrored(w, f.px[Math.floor(54 * 0.25) * 96 + 20], 0.25, px(T.grass), out); }
        const c = con(px(d.map((v, i) => Math.round(v + (out[i] - v) * gone))), g), what = `heat ${heat}, ${hour(f.n).toFixed(1)} degrees`;
        if (hour(f.n) < 0) { if (c < least) { least = c; lowAt = what; } } else if (c < dayLeast) { dayLeast = c; day = what; }
        (from[heat] ??= []).push(c);
      });
    }
    if (job === 'jumps') parentPort.postMessage({ bad: worst > 6, say: `the most an ink of land moves in one of 200 pictures: ${worst} of 255 (at most 6), ${at}` });
    else parentPort.postMessage({ bad: least < 1.5, say: `water against open grass once the sun is down: at least ${least.toFixed(2)} (1.5; ${lowAt}). Before that, while the river goes over from darker to lighter than the grass, ${dayLeast.toFixed(2)} at worst (${day}); under 1.5 between ${HEATS.map((h) => { const k = from[h].map((c, i) => (c < 1.5 && hour(i) >= 0 ? i : -1)).filter((i) => i >= 0); return k.length ? `${hour(k[0]).toFixed(0)} and ${hour(k[k.length - 1]).toFixed(0)} (heat ${h})` : `none (heat ${h})`; }).join(', ')}` });
  }
}
