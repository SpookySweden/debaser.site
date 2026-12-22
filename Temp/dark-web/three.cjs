// node three.cjs <out.png> <f[,x,y,z]> ...: a row a view: today, the clay as it was first approved (the prototype's engine, in Temp/dark-web/approved), and the clay as it is now. SIZE as clay.cjs; CELL=6 draws a cell 6 across.
const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const [out, ...views] = process.argv.slice(2);
const [w, h] = (process.env.SIZE || '600x337').split('x').map(Number);
if (process.env.PART) {
  const kit = require('./kit.cjs');
  const { spreadAt } = kit.load('cyclical/cosmology.js');
  const W = kit.load('cyclical/darkweb.js');
  if (process.env.PART === 'approved') kit.D.HAIRS.on = false;
  else W.SIGNS.clay = process.env.PART === 'new';
  for (const v of views) {
    const [f, x, y, z] = v.split(',').map(Number);
    const s = kit.sky({ f, cam: { x: x || 0.5, y: y || 0.25, z: z || 1 / spreadAt(f) }, w, h });
    for (let i = 0; i < 3; i += 1) s.draw();
    fs.writeFileSync(path.join(kit.PICS, `${process.env.PART}-${v.replace(/,/g, '_')}.raw`), Buffer.from(s.pixels.buffer));
  }
} else {
  const old = path.join(__dirname, 'approved');
  if (!fs.existsSync(old)) {
    fs.mkdirSync(old);
    spawnSync('git fetch -q --depth 1 origin claude/dark-web-1222-6fb210 && git archive FETCH_HEAD app/lib/backdrops app/theme/tokens.css | tar -x -C Temp/dark-web/approved', { cwd: path.join(__dirname, '..', '..'), shell: true, stdio: 'inherit' });
  }
  for (const part of ['today', 'approved', 'new']) {
    const r = spawnSync(process.execPath, [__filename, out, ...views], { stdio: 'inherit', env: { ...process.env, PART: part, DARKWEB_OUT: `out-${part === 'approved' ? 'approved' : 'new'}`, ...(part === 'approved' ? { DARKWEB_ROOT: path.join(__dirname, 'approved') } : {}), ...(part === 'new' ? { MADE: '1' } : {}) } });
    if (r.status !== 0) process.exit(1);
  }
  process.env.MADE = '1';
  process.env.DARKWEB_OUT = 'out-new';
  const { sheet, PICS } = require('./kit.cjs');
  const clock = (f) => `${Math.floor(f * 60)}:${String(Math.floor((f * 3600) % 60)).padStart(2, '0')} of the hour`;
  const frames = [];
  for (const v of views) for (const [part, name] of [['today', 'TODAY'], ['approved', 'AS FIRST SHOWN (dots, falling gas)'], ['new', 'NEW, THE CALM ONE']]) {
    const b = fs.readFileSync(path.join(PICS, `${part}-${v.replace(/,/g, '_')}.raw`));
    frames.push({ words: `${name}   ${clock(Number(v.split(',')[0]))}`, pixels: new Uint32Array(b.buffer, b.byteOffset, b.length / 4), w, cw: w, ch: h, k: Number(process.env.K || Math.round(1200 / w)) });
  }
  sheet(path.resolve(PICS, out), frames, Number(process.env.COLS || 3));
}
