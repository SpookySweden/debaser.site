// The first glow over one star's sky: bright, orange, deep red, black (the hours of the cycle below), by the universe's age.
//   node Temp/NIGHT-SKY/first-glow.cjs <out folder>
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const [out, what] = process.argv.slice(2);
const HOURS = [4, 5.2, 6, 7, 8.2, 10];
const file = (h) => path.join(os.tmpdir(), `first-glow-${h}.bin`);
if (what === undefined) {
  fs.mkdirSync(out, { recursive: true });
  Promise.all(HOURS.map((h) => new Promise((done) => spawn(process.execPath, [__filename, out, String(h)], { stdio: 'inherit' }).on('exit', (code) => done([h, code]))))).then((ran) => {
    const good = ran.filter(([, code]) => code === 0).map(([h]) => h);
    const P = require('./pictures.cjs');
    P.png(path.join(out, 'first-glow.png'), good.map((h) => new Uint32Array(new Uint8Array(fs.readFileSync(file(h))).buffer)), 2, 1);
    console.log('drawn:', good.join(', '));
    process.exit(good.length === HOURS.length ? 0 : 1);
  });
} else {
  const P = require('./pictures.cjs');
  const p = P.into({ kind: 'spiral', hour: Number(what), lives: [[10, 'unlit'], [18, 'young']] });
  const g = p.sky;
  let [k, best] = [0, Infinity];
  g.systems.forEach((s, n) => { const off = Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - 0.5) + Math.abs(s.y) / 2000; if (off < best) [k, best] = [n, off]; });
  P.stand(p, k, { zoom: 0.05, turn: 0.35 });
  fs.writeFileSync(file(what), Buffer.from(P.shot(p, true, 24).buffer));
  const said = P.L.of('starfieldplus/nightsky.ts').skyHour(Number(what) / 60);
  console.log('hour', what, 'glow', said.glow.toFixed(2), 'cooled', said.cooled.toFixed(2), 'along', P.L.of('starfieldplus/faraway.ts').farNow.along);
}
