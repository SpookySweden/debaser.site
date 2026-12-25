// DROWNED and SALT WORLDS, the labelled pictures for Luke. A strip: the world as it is now beside the ordinary world it would have
// been, five views each. node Temp/old-strip.cjs strip <system> <planet> <out.jpg>   |   node Temp/old-strip.cjs orbits <out.jpg>
// (Each world is drawn in a run of its own: the ordinary one with the line that names the old kinds taken out of planet.ts.)
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const PLANET = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain/planet.ts');
const LINE = '  if (age > OLD) return agedKind(kindOf(body, light, roll));\n';
const DROWNED = [[14, 2], [132, 1], [159, 1], [191, 1], [192, 1], [198, 1], [199, 0], [238, 1], [252, 2], [259, 0]];
const SALT = [[63, 0], [128, 0], [129, 0], [130, 0], [138, 0], [192, 0], [203, 0], [207, 0], [238, 0], [248, 0]];
const NEAR = 1.006;
const [W, H, S, LAB] = [304, 200, 2, 34];

function views(k, p, only) {
  const D = require('./old-draw.cjs');
  const { T, unit } = D;
  const s = D.subject(k, p);
  const kind = s.world.kind;
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const from = [-0.3, 0.25, 0.9];
  // (The sheet of all of them has its clouds off, so the ground is what is judged.)
  const orbit = { from, r: 92, sun: unit([-0.75, 0.35, 0.8]), noCloud: only === 'orbit' };
  const out = [D.draw(s, orbit, W, H)];
  if (only !== 'orbit') {
    // The place: the shore (or bench, or stack) with the most to see round it, over a thousand looked at.
    const pts = T.fibonacci(24000);
    const at = (n) => [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    const heightAt = (q) => T.sample(s.world, ...q, 0.004, false);
    const round = (q, r) => {
      const e = unit(cross([0.1, 1, 0.2], q));
      const n = cross(q, e);
      return Array.from({ length: 12 }, (_, i) => unit(q.map((c, j) => c + r * (Math.cos(i * 0.5236) * e[j] + Math.sin(i * 0.5236) * n[j]))));
    };
    const best = (score) => {
      let top = [-Infinity, null];
      for (let n = 0; n < 24000; n += 1) {
        const q = at(n);
        if (Math.abs(q[1]) > 0.75) continue;
        const v = score(q);
        if (v > top[0]) top = [v, q];
      }
      return top[1];
    };
    const coastal = (r) => (q) => {
      const h = heightAt(q);
      if (h < 0.0005 || h > (kind === 'salt' ? 0.05 : 0.05)) return -1;
      const wet = round(q, r).filter((o) => heightAt(o) < 0).length;
      // (On a DROWNED world, a ring island's: low land, and a pale lagoon beside it.)
      if (kind === 'drowned') return round(q, r).filter((o) => { const d = heightAt(o); return d < 0 && d > -0.05; }).length + round(q, r).filter((o) => { const d = heightAt(o); return d > 0 && d < 0.1; }).length;
      return 6 - Math.abs(6 - wet) + Math.min(3, 0.2 * Math.max(...round(q, r / 2).map(heightAt)) * 10);
    };
    // (A SALT world's: how far out from the pans' edge, salt.ts; the way out from there; and whether the pan and its shores lie clear before and behind. The desert it would have been is looked at in the same place.)
    const SA = D.load(D.SF + '/terrain/salt.ts');
    const outAt = (q) => { SA.saltAt(s.world, 0, ...q, 0.004, true); return SA.OUTWARD[0]; };
    const outWay = (q) => { outAt(q); const g = [SA.OUTWARD[1], SA.OUTWARD[2], SA.OUTWARD[3]]; const o = g.reduce((v, c, i) => v + c * q[i], 0); return unit(g.map((c, i) => c - o * q[i])); };
    const clear = (want) => (q) => { const o = outAt(q); if (Math.abs(o - want) > 0.02) return -99; const u = outWay(q); let v = 0; for (const t of [-0.5, -0.3, -0.15, 0.1, 0.2, 0.3, 0.4]) v -= Math.abs(outAt(unit(q.map((c, i) => c + t * u[i]))) - Math.max(-0.3, o + t)); return v; };
    const dry = kind !== 'drowned' && process.env.OLD_SALT === '1';
    const coast = dry ? best(clear(0.06)) : best(coastal(kind === 'drowned' ? 0.05 : 0.03));
    const stand = kind === 'drowned' ? best((q) => { const h = heightAt(q); return h > 0.5 && h < 1.1 && h >= Math.max(...round(q, 0.004).map(heightAt)) ? 1 - 0.05 * round(q, 0.02).filter((o) => heightAt(o) > 0).length : -1; }) : dry ? best(clear(0.02)) : best(coastal(0.012));
    // Looking from the water (or the pan) at the land.
    const toLand = (q) => { const l = round(q, 0.02); const h = l.map(heightAt); const o = l[h.indexOf(Math.max(...h))]; return unit(o.map((c, i) => c - q[i])); };
    const sunAt = (q, head, up, side) => { const r = cross(head, q); return unit(q.map((c, i) => Math.sin(up) * c + Math.cos(up) * (Math.cos(side) * head[i] + Math.sin(side) * r[i]))); };
    // (From the air out over the pan and its shores; lower, down the steps to the pan. Along the shores a little, so the steps run away from the eye and are seen side by side.)
    const aslant = (q, to) => { const u = outWay(q); const r = cross(u, q); return unit(u.map((c, i) => to * c + 0.7 * r[i])); };
    const [c, g] = dry ? [aslant(coast, -1), aslant(stand, -1)] : [toLand(coast), kind === 'drowned' ? unit(cross(stand, [0.3, 1, 0.1])) : toLand(stand)];
    const high = dry ? best(clear(0.12)) : coast;
    const m = dry ? aslant(high, 1) : c;
    out.push(D.draw(s, { at: high, heading: m, away: 1.12, sun: sunAt(high, m, 0.8, 2.2) }, W, H));
    out.push(D.draw(s, { at: coast, heading: c, away: 1.02, sun: sunAt(coast, c, 0.7, 2.2) }, W, H));
    out.push(D.draw(s, { at: stand, heading: g, away: NEAR, sun: sunAt(stand, g, 0.6, 2.2) }, W, H));
    out.push(D.draw(s, { at: stand, heading: g, away: NEAR, sun: sunAt(stand, g, 0.07, 0.5) }, W, H));
  }
  return { id: s.body.id, kind, out };
}

if (process.env.OLD_ONE) {
  const [k, p, only, file] = process.env.OLD_ONE.split(' ');
  const { id, kind, out } = views(Number(k), Number(p), only);
  fs.writeFileSync(file, Buffer.concat(out.map((o) => Buffer.from(o.buffer))));
  console.log(JSON.stringify({ id, kind, n: out.length }));
  return;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'old-strip-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
const src = fs.readFileSync(PLANET, 'utf8').replace(/\r\n/g, '\n');
if (src.split(LINE).length !== 2) throw new Error('the line that names the old kinds has moved');
const young = path.join(tmp, 'planet.ts');
fs.writeFileSync(young, src.replace(LINE, ''));
let made = 0;
function run(k, p, only, ordinary) {
  const file = path.join(tmp, `v${(made += 1)}`);
  return new Promise((done, fail) => {
    const c = spawn(process.execPath, [__filename], { env: { ...process.env, OLD_ONE: `${k} ${p} ${only} ${file}`, OLD_SALT: SALT.some(([a, b]) => a === Number(k) && b === Number(p)) ? '1' : '0', ...(ordinary ? { SRC_OVERRIDES: JSON.stringify({ 'planet.ts': young }) } : {}) } });
    let said = '';
    c.stdout.on('data', (d) => (said += d));
    c.stderr.on('data', (d) => (said += d));
    c.on('close', (code) => {
      if (code !== 0) return fail(new Error(said));
      const b = fs.readFileSync(file);
      const facts = JSON.parse(said.trim().split('\n').pop());
      const all = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
      done({ ...facts, pics: Array.from({ length: facts.n }, (_, n) => all.subarray(n * W * H, (n + 1) * W * H)) });
    });
  });
}
async function jpg(panels, across, file, scale = S) {
  const sharp = require('sharp');
  const [w, h, g] = [W * scale, H * scale, 10];
  const TW = across * (w + g) + g;
  const TH = Math.ceil(panels.length / across) * (h + LAB + g) + g;
  const parts = [];
  for (const [n, { px, text }] of panels.entries()) {
    const left = g + (n % across) * (w + g);
    const top = g + Math.floor(n / across) * (h + LAB + g);
    const rgb = Buffer.alloc(W * H * 3);
    for (let i = 0; i < W * H; i += 1) { rgb[i * 3] = px[i] & 255; rgb[i * 3 + 1] = (px[i] >>> 8) & 255; rgb[i * 3 + 2] = (px[i] >>> 16) & 255; }
    parts.push({ input: await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).resize(w, h, { kernel: 'nearest' }).png().toBuffer(), left, top: top + LAB });
    parts.push({ input: Buffer.from(`<svg width="${w}" height="${LAB}"><text x="2" y="26" font-family="monospace" font-weight="bold" font-size="${Math.min(26, Math.floor((w - 6) / (text.length * 0.61)))}" fill="#fff">${text}</text></svg>`), left, top });
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await sharp({ create: { width: TW, height: TH, channels: 3, background: '#181818' } }).composite(parts).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toFile(file);
  console.log(file, TW, TH);
}
(async () => {
  const [what, ...rest] = process.argv.slice(2);
  if (what === 'strip') {
    const [now, was] = await Promise.all([run(rest[0], rest[1], 'all', false), run(rest[0], rest[1], 'all', true)]);
    const names = ['FROM ORBIT', 'FROM MID AIR', 'LOW OVER THE SHORE', 'ON THE GROUND, DAY', 'ON THE GROUND, DUSK'];
    const N = (one) => (one.kind === 'drowned' || one.kind === 'salt' ? `NEW: ${one.kind.toUpperCase()}` : `WAS: ${one.kind.toUpperCase()}`);
    await jpg(names.flatMap((name, n) => [now, was].map((one) => ({ px: one.pics[n], text: `${N(one)}, ${name}` }))), 2, rest[2]);
  } else {
    const all = [...DROWNED, ...SALT];
    const got = [];
    // (Four at a time.)
    const list = all.map((v, n) => [n, ...v]);
    await Promise.all([0, 1, 2, 3].map(async () => { for (let v = list.shift(); v !== undefined; v = list.shift()) got[v[0]] = await run(v[1], v[2], 'orbit', false); }));
    await jpg(got.map((one) => ({ px: one.pics[0], text: `${one.kind.toUpperCase()} ${one.id.toUpperCase()}, NO CLOUDS` })), 4, rest[0], 1.5);
  }
})().catch((e) => { console.error(e); process.exit(1); });
