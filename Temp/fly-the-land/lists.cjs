// The page's own file of near things (public/land/things.bin) laid out as the bench reads its lists: `asBench()` gives the folder.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), DIR = path.join(__dirname, 'out/lists'), FROM = path.join(__dirname, '../../public/land/things.bin');
const back = (a, w) => { const o = Buffer.alloc(a.length), m = a.length / w; for (let k = 0; k < a.length; k += 1) o[k] = a[(k % w) * m + Math.floor(k / w)]; return o; };
function asBench() { const b = fs.readFileSync(FROM), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)), body = zlib.gunzipSync(b.subarray(4 + n)), cut = h.rows * 32; fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, 'things.json'), JSON.stringify(h)); fs.writeFileSync(path.join(DIR, 'things.bin'), back(body.subarray(0, cut), 32)); fs.writeFileSync(path.join(DIR, 'things.water'), back(body.subarray(cut), 40)); return DIR; }
/** ...and its squares, taken into the bench's own page by the bench's own unpacker (Temp/round-ground/pack.cjs): what isn't in the files isn't there for the page either. */
const coarse = () => ['ball', 'far'].flatMap((f) => { const b = fs.readFileSync(path.join(path.dirname(FROM), `${f}.bin`)); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))).heads.map((h) => h[0]); }).filter((n) => +n[0] < 4);
async function squares(page) {
  const { UNPACK } = require('../round-ground/pack.cjs'); await page.evaluate((t) => { window.eval(`${t}; window.unpackOne = unpack; window.OF = [];`); }, UNPACK);
  for (const f of ['ball', 'far', 'middle', 'low', 'near']) { const b = fs.readFileSync(path.join(path.dirname(FROM), `${f}.bin`)), n = b.readUInt32LE(0); await page.evaluate(async ([h, t]) => { window.OF.push(await window.unpackOne(h, t)); }, [JSON.parse(b.subarray(4, 4 + n)).heads, b.subarray(4 + n).toString('base64')]); }
  // (A WORLD FROM AFAR: levels 0 to 3 are a map in the page, so here too, its inks and rivers told by the bench's own shares.)
  const names = coarse();
  await page.evaluate(async (all) => { window.INKS = new Map(await Promise.all(all.map(async (n) => [n, { paper: new Uint8Array(await (await fetch(`/p/${n}`)).arrayBuffer()), courses: new Float32Array(await (await fetch(`/r/${n}`)).arrayBuffer()) }]))); }, names);
  await page.evaluate(() => { const own = source.get; source.get = (l, f, i, j) => { if (l > 8) return own(l, f, i, j); for (const get of window.OF) { const n = ROUND.nameOf(l, f, i, j), s = get(n); if (s) { if (l < 4 && window.INKS.has(n)) Object.assign(s, window.INKS.get(n)); return s; } } return null; }; source.ask = () => {}; });
}
module.exports = { asBench, squares, coarse };
if (require.main === module) asBench();
