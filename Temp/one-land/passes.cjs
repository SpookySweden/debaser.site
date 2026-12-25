// THE FALL, TAKEN APART. At N heights of the fall four pictures of the same eye: as it is shown; how far off each cell's ground is (so its place on the ball is known); its ink before light and air; which level drew it, how much
// of it is water, how much sun. node -r ./Temp/one-land/pw.cjs Temp/one-land/passes.cjs [--n 18] [--name fall]   into Temp/one-land/out/<name>/
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), W = require('../round-ground/world.cjs'), F = require('../round-ground/fall.cjs'), { need } = require('../round-ground/need.cjs'), { stage } = require('../round-ground/stage.cjs'), { hour, behind } = require('../round-ground/hour.cjs'), { png } = require('../world-ladder/lib.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, N = +opt('n', 18), NAME = opt('name', 'fall'), DIR = path.join(__dirname, 'out', NAME);
const LAST = "${counts ? 'oC = vec4(1.0 / 255.0, 0, 0, 1);' : ''}", put = (t) => [[path.join('round', 'words.ts'), LAST, t]];
const PASSES = {
  shown: null,
  far: put('{ float e = clamp(log2(length(vR) / 0.25) / 28.0, 0.0, 1.0) * 16777215.0, r = floor(e / 65536.0), g_ = floor((e - r * 65536.0) / 256.0); oC = vec4(r / 255.0, g_ / 255.0, floor(e - r * 65536.0 - g_ * 256.0) / 255.0, 1); }'),
  ink: put('oC = vec4(a.rgb, 1);'),
  told: put('oC = vec4((float(vSquare.z) * 16.0 + floor(vHow.x * 15.0 + 0.5)) / 255.0, wetNow, a.a, 1);'),
};
(async () => {
  fs.mkdirSync(DIR, { recursive: true }); const C = W.code(), q = W.river(), t0 = Date.now(), times = Array.from({ length: N }, (_, k) => (k + 0.5) / N), eyes = times.map((t) => F.eyeAt(C, q, F.heightAt(t))), H = hour(q.at, { yaw: q.yaw, az: 330, high: 38 });
  const list = await need(C, eyes, { say: console.log }); console.log(list.length, 'squares', Date.now() - t0, 'ms');
  fs.writeFileSync(path.join(DIR, 'eyes.json'), JSON.stringify({ q, times, up: times.map((t) => F.heightAt(t)), eyes, list }));
  await Promise.all(Object.entries(PASSES).map(async ([name, plants]) => {
    const S = await stage({ look: H.look, plants: plants ?? [], knobs: plants ? { looks: 0 } : {} }); await S.all(list); if (!plants) await S.things();
    for (let k = 0; k < N; k += 1) { const r = await S.picture(eyes[k], { whole: true, sky: plants ? undefined : behind(eyes[k], q.at, H) }), n = `${name}-${String(k).padStart(2, '0')}`; if (plants === null || name === 'ink') png(path.join(DIR, `${n}.png`), r.px, 600, 323); if (plants) fs.writeFileSync(path.join(DIR, `${n}.raw.gz`), zlib.gzipSync(r.px)); console.log(n, Date.now() - t0, JSON.stringify(r.told.levels)); }
    if (S.wrong.length) console.log(name, S.wrong.slice(0, 4)); await S.close();
  }));
  // The squares themselves, so that a place can be asked at home what each level says of it.
  const all = path.join(DIR, 'squares'); fs.mkdirSync(all, { recursive: true }); for (const n of list) fs.copyFileSync(W.fileOf(n), path.join(all, path.basename(W.fileOf(n)))); W.rest(); console.log('done', Date.now() - t0); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
