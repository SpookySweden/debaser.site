// The first glow over one star's sky, by the universe's age. `GLOW_TREE`: another tree of the code too (today's), in the row above.
//   node Temp/NIGHT-SKY/first-glow.cjs <out folder>
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const [out, what, row = ''] = process.argv.slice(2);
const ROWS = process.env.GLOW_TREE ? ['before', ''] : [''];
const HOURS = (process.env.GLOW_HOURS ?? '2,4.5,6,9.5').split(',').map(Number);
const file = (h, of) => path.join(os.tmpdir(), `first-glow-${of}${h}.bin`);
if (what === undefined) {
  fs.mkdirSync(out, { recursive: true });
  const all = ROWS.flatMap((of) => HOURS.map((h) => [h, of]));
  Promise.all(all.map(([h, of]) => new Promise((done) => spawn(process.execPath, [__filename, out, String(h), of], { stdio: 'inherit', env: { ...process.env, ...(of === '' ? {} : { NIGHT_SKY_TREE: process.env.GLOW_TREE }) } }).on('exit', (code) => done([[h, of], code]))))).then((ran) => {
    const good = ran.filter(([, code]) => code === 0).map(([one]) => one);
    const P = require('./pictures.cjs');
    P.png(path.join(out, 'first-glow.png'), good.map(([h, of]) => new Uint32Array(new Uint8Array(fs.readFileSync(file(h, of))).buffer)), Number(process.env.GLOW_COLS ?? 2), 1);
    console.log('drawn:', good.map(([h, of]) => of + h).join(', '));
    process.exit(good.length === all.length ? 0 : 1);
  });
} else {
  const P = require('./pictures.cjs');
  const p = P.into({ kind: 'spiral', hour: Number(what), lives: [[10, 'unlit'], [18, 'young']] });
  const g = p.sky;
  let [k, best] = [0, Infinity];
  g.systems.forEach((s, n) => { const off = Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - 0.5) + Math.abs(s.y) / 2000; if (off < best) [k, best] = [n, off]; });
  P.stand(p, k, { zoom: 0.05, turn: 0.35 });
  fs.writeFileSync(file(what, row), Buffer.from(P.shot(p, true, 24).buffer));
  const said = P.L.of('starfieldplus/nightsky.ts').skyHour(Number(what) / 60);
  console.log(row, 'hour', what, 'glow', said.glow.toFixed(2), 'cooled', said.cooled?.toFixed(2), 'along', P.L.of('starfieldplus/faraway.ts').farNow.along);
}
