/*
 * THE PICKER, part 1, looked at: three systems, from the whole family to low beside a world, at the size of the owner's window (600 x 323 cells). Each three times: as it is today; fine dots and the picked world's line unbroken; every line unbroken.
 *   node Temp/picker/look.cjs <out folder>        some minutes: nine engines, four at a time. Out: one sheet a system, and each picture alone at three dots a cell
 */
'use strict';
const fs = require('node:fs'), { spawn } = require('node:child_process'), sharp = require('sharp');
const { open, find } = require('./kit.cjs'), W = 600, H = 323, out = process.argv[2], at = process.argv.indexOf('--part');
const WAYS = [['today', 'AS IT IS TODAY', {}], ['fine', 'FINE DOTS, ONE UNBROKEN LINE', { lines: true }], ['solid', 'EVERY LINE UNBROKEN', { lines: true, solid: true }]];
const SYSTEMS = [['many', 'A LARGE FAMILY', [5, 12], (q) => q.moons.length > 0 && !q.ring], ['ring', 'A RINGED WORLD', [3, 6], (q) => q.ring && q.moons.length > 1], ['few', 'A HOT SUN', [3, 5], (q) => q.moons.length > 0 && !q.ring, { hottest: true }, ['young']]];
/** For one question more: the picked world's line twice as bright (put in as the code is read: the site has no such thing). */
const BRIGHTER = ['starfieldplus/draw-orbits.ts', '* shownFor, much = line.light;', '* shownFor, much = line.light * (line.least < 1.35 ? 2 : 1);'];
const STAGES = ['family', 'closer', 'moons', 'beside'], SAID = { family: 'THE WHOLE FAMILY', closer: 'CLOSER TO ITS SUN', moons: 'A WORLD WITH ITS MOONS', beside: 'BESIDE IT' };
function part(way, system) {
  const [, , worlds, good, how, stages] = SYSTEMS.find((x) => x[0] === system), me = open({ picker: way === 'bright' ? { lines: true } : WAYS.find((x) => x[0] === way)[2], plants: way === 'bright' ? [BRIGHTER] : [], stages }), { k, p } = find(me, worlds, good, how);
  const keep = (stage) => { fs.writeFileSync(`${out}/${system}-${stage}-${way}.cells`, Buffer.from(me.draw().buffer)); };
  keep('family');
  me.near(0.3); keep('closer');
  me.world(k, p); keep('beside');
  const planet = me.g.systems[k].planets[p];
  console.log(way, system, JSON.stringify({ k, p, worlds: me.g.systems[k].planets.length, heat: me.g.systems[k].heat, moons: planet.moons.length, radius: planet.radius, most: me.most() }));
  me.near(me.most() * 0.95, 90); keep('moons');
}
const picture = (file, by) => { const b = fs.readFileSync(file), px = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), o = Buffer.alloc(W * by * H * by * 3); for (let y = 0; y < H * by; y += 1) for (let x = 0; x < W * by; x += 1) { const q = px[Math.floor(y / by) * W + Math.floor(x / by)] || 0xff050703, i = (y * W * by + x) * 3; o[i] = q & 255; o[i + 1] = (q >>> 8) & 255; o[i + 2] = (q >>> 16) & 255; } return { input: o, raw: { width: W * by, height: H * by, channels: 3 } }; };
const words = (list, w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${list.map(([t, x, y, size]) => `<text x="${x}" y="${y}" font-family="Liberation Sans, DejaVu Sans, Arial, sans-serif" font-weight="bold" font-size="${size}" fill="#ffffff">${t}</text>`).join('')}</svg>`);
/** The two nearest looks of the large family, the picked line as designed and twice as bright. */
async function brighter() {
  const by = 3, gap = 24, w = 2 * W * by + 3 * gap, top = 90, row = H * by + 30, put = [];
  ['moons', 'beside'].forEach((stage, r) => ['fine', 'bright'].forEach((way, c) => put.push({ ...picture(`${out}/many-${stage}-${way}.cells`, by), left: gap + c * (W * by + gap), top: top + r * row })));
  await sharp({ create: { width: w, height: top + 2 * row, channels: 3, background: '#0f0e14' } }).composite([...put, { input: words([['THE PICKED LINE AS DESIGNED', gap, 64, 46], ['TWICE AS BRIGHT', 2 * gap + W * by, 64, 46]], w, top + 2 * row) }]).png({ compressionLevel: 9 }).toFile(`${out}/PICKED-BRIGHTER.png`);
}
async function sheet([system, name]) {
  // (One system's part of the sheet.)
  const by = 2, gap = 24, top = 150, side = W * by + gap, row = H * by + 70, w = 3 * side + gap, h = top + STAGES.length * row, put = [], text = [[name, gap, 70, 60]];
  WAYS.forEach(([, says], c) => text.push([says, gap + c * side, 130, 42]));
  STAGES.forEach((stage, r) => { text.push([SAID[stage], gap, top + r * row + H * by + 46, 38]); WAYS.forEach(([way], c) => put.push({ ...picture(`${out}/${system}-${stage}-${way}.cells`, by), left: gap + c * side, top: top + r * row })); });
  await sharp({ create: { width: w, height: h, channels: 3, background: '#0f0e14' } }).composite([...put, { input: words(text, w, h) }]).png({ compressionLevel: 9 }).toFile(`${out}/part-${system}.png`);
  for (const stage of STAGES) for (const [way] of WAYS) { const { input, raw } = picture(`${out}/${system}-${stage}-${way}.cells`, 3); await sharp(input, { raw }).png({ compressionLevel: 9 }).toFile(`${out}/${system}-${stage}-${way}.png`); }
}
(async () => {
  if (at > 0) { part(...process.argv[at + 1].split(',')); return; }
  fs.mkdirSync(out, { recursive: true });
  const jobs = SYSTEMS.flatMap(([s]) => WAYS.map(([way]) => `${way},${s}`));
  jobs.push('bright,many');
  await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length > 0) { const job = jobs.shift(); await new Promise((ok, no) => spawn(process.execPath, [__filename, out, '--part', job], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? ok() : no(new Error(job))))); } }));
  await Promise.all([...SYSTEMS.map(sheet), brighter()]);
  const parts = SYSTEMS.map(([s]) => `${out}/part-${s}.png`), { width, height } = await sharp(parts[0]).metadata();
  await sharp({ create: { width, height: height * parts.length, channels: 3, background: '#0f0e14' } }).composite(parts.map((input, n) => ({ input, left: 0, top: n * height }))).png({ compressionLevel: 9 }).toFile(`${out}/ORBIT-LINES.png`);
  for (const f of fs.readdirSync(out)) if (f.endsWith('.cells')) fs.unlinkSync(`${out}/${f}`);
})().catch((e) => { console.error(e); process.exit(1); });
