/*
 * PICTURES OF ONE CLOUD, every cell looked at from where the eye truly is, on near-black, in the page's own dots (`kept.ts` paint, its inks and its scatter). By the engine's own law (`march.ts` `Phase`; the bench it came from was `law.cjs`).
 *   node Temp/nebula-near/see.cjs <name> size=600x323 cols=3 big=2 [hands=4] <picture> <picture> ...
 * A picture: `label:law=new,eye=x/y/z,at=x/y/z[,set.name=number ...]`; `far=2.6`: from so far off its middle along `eye` as a way. law=old: today's look (as far as one cell each can show it).
 */
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path');
const args = isMainThread ? process.argv.slice(2) : workerData.args;
const opt = Object.fromEntries(args.slice(1).filter((a) => /^\w+=/.test(a)).map((a) => a.split(/=(.*)/s)));
const pictures = args.slice(1).filter((a) => /^[\w. -]+:/.test(a)).map((a) => { const [, label, more] = /^([\w. -]+):(.*)$/s.exec(a); return { label, ...Object.fromEntries(more.split(',').filter(Boolean).map((q) => q.split(/=(.*)/s))) }; });
const [W, H] = (opt.size ?? '600x323').split('x').map(Number);
/** THE WAY IN, for the film: t from 0 (far off) to 1 (deep inside), one smooth line, and what is looked at on it. */
const WAYS = { bay: [[[0, 2.05, 2.56], [0, 1.1, 1.37], [0, 0.593, 0.742], [0.1, 0.3, 0.4], [0.1, 0.08, 0.1], [-0.08, 0.0, -0.1]], [[0, 0, 0.05], [-0.05, 0, 0.15], [-0.08, 0, 0.2], [-0.02, -0.05, 0.02], [-0.2, -0.02, -0.25], [-0.35, 0.04, -0.6]]], right: [[[0, 2.05, 2.56], [0, 1.1, 1.37], [0, 0.593, 0.742], [0.2, 0.28, 0.42], [0.22, 0.05, 0.15], [0.05, -0.04, -0.02]], [[0, 0, 0.05], [-0.05, 0, 0.15], [-0.06, 0, 0.2], [0.05, -0.1, 0], [-0.15, -0.05, -0.2], [-0.4, 0.02, -0.4]]] };
const [WAY, LOOK] = WAYS[opt.way ?? 'bay'];
const smoothly = (list, t) => { const at = Math.max(0, Math.min(list.length - 1.0001, t * (list.length - 1))), i = Math.floor(at), f = at - i, q = (k) => list[Math.max(0, Math.min(list.length - 1, k))]; return [0, 1, 2].map((c) => { const [a, b, d, e] = [q(i - 1)[c], q(i)[c], q(i + 1)[c], q(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }); };
const nums = (s) => s.split('/').map(Number);
// (A film: `film=10 fps=30`, in for half of it and out again by the same way; straight into ffmpeg, picture by picture.)
if (opt.film !== undefined) { const N = Math.round(Number(opt.film) * Number(opt.fps ?? 30)); for (let n = 0; n < N; n += 1) { const u = n / (N - 1), go = u < 0.52 ? u / 0.52 : (1 - u) / 0.48, t = go < 0.5 ? 0.5 * (go / 0.5) ** 1.25 : 1 - 0.5 * ((1 - go) / 0.5) ** 1.35; pictures.push({ label: `f${n}`, law: opt.law ?? 'new', t: String(Math.max(0, Math.min(1, t))) }); } }
if (!isMainThread) {
  const { ROOT, loader, tell, told, cloudOf, inksOf, norm } = require('./cloud.cjs'), { phaseAt, smooth, M, K } = require('./law.cjs');
  tell(workerData.told);
  const L = loader(ROOT, [[K, 'const WHICH = scatter(', 'export const WHICH = scatter(']]), R = L.of(M), KP = L.of(K), V = L.of('starfieldplus/nebula/volume.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
  const { v, on } = cloudOf(L), inks = inksOf(L), base = { ...R.NEARER, towers: [...R.NEARER.towers] }, lookWas = { ...R.LOOK };
  const focal = 0.9 * H;
  // Stars: far ones, and those of the galaxy round about, at their places (seeded).
  let s = 4321; const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const stars = Array.from({ length: 5200 }, (_, k) => { const [a, z, r] = [random() * 2 * Math.PI, random() * 2 - 1, k < 700 ? 0.15 + 2.6 * random() : 40]; const c = Math.sqrt(1 - z * z), warm = random(); return { x: r * c * Math.cos(a), y: r * z, z: r * c * Math.sin(a), much: 0.25 + 0.75 * random() ** 3, hue: warm < 0.55 ? [1, 0.72, 0.5] : warm < 0.85 ? [1, 0.95, 0.86] : [0.66, 0.8, 1] }; });
  const hash = (a, b, c, k) => { let q = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647) + Math.imul(k, 1274126177)) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const draw = (p) => {
    const at = p.t !== undefined ? smoothly(LOOK, Number(p.t)) : nums(p.at ?? '0/0/0');
    let eye = p.t !== undefined ? smoothly(WAY, Number(p.t)) : nums(p.eye);
    if (p.far !== undefined) eye = norm(eye).map((q, i) => q * Number(p.far) + (p.round === 'at' ? at[i] : 0));
    const f = norm(at.map((q, i) => q - eye[i])), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], off = Math.hypot(...eye);
    Object.assign(R.NEARER, base, { towers: [...base.towers] });
    Object.assign(R.LOOK, lookWas);
    const phase = p.law === 'old' ? { near: 0, inside: 0, sky: 0 } : phaseAt(off);
    const met = { near: phase.near, inside: phase.inside, pixel: 1 / focal, to: Infinity };
    let grains = p.law === 'old' ? 0 : 1;
    for (const [k, to] of Object.entries(p)) { const m = /^(phase|look|t)\.(\w+)$/.exec(k); if (m === null) { if (k === 'grains') grains = Number(to); continue; } if (m[1] === 't') R.NEARER.towers[Number(m[2])] = Number(to); else (m[1] === 'phase' ? (m[2] in met ? met : R.NEARER) : R.LOOK)[m[2]] = Number(to); }
    KP.ALIKE.light = 0.02;
    const frame = { nx: f[0], ny: f[1], nz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], plane: 1, left: -W / 2 / focal, low: -H / 2 / focal, wide: W / focal, high: H / focal, w: W, h: H };
    const px = new Uint32Array(W * H), law = p.law === 'old' ? undefined : { near: true, inside: p.outside === undefined };
    // (`kept=1`: as the page has it: from pictures it keeps, looked at from here (or, `from=x/y/z`, from there): before you in depths, round you as one sky; laid as it lays them.)
    if (p.kept !== undefined) {
      const at_ = p.from === undefined ? eye : nums(p.from), far_ = Math.hypot(...at_), here = [{ v, on, x: at_[0], y: at_[1], z: at_[2] }], my = { ...inks, expose: 1 }, sheet = new Int32Array(W * H), look1 = (fr) => V.finish(KP.paint(here, fr, my, 1, law));
      const tiles = far_ < 1 ? KP.joined(KP.within(() => Math.round(Math.min(150, focal * 0.54))).map(look1)) : (() => { const fr = KP.outside(...at_, Math.round(Math.min(Number(p.dots ?? 700), (2 * 0.98 * focal) / Math.sqrt(far_ ** 2 - 0.9604)))); return law !== undefined && phaseAt(far_).near > 0 ? V.finish(KP.paintDeep(here[0], fr, my, 1, law)) : [look1(fr)]; })();
      const c = { x: eye[0], y: eye[1], z: eye[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal };
      KP.lay(sheet, W, H, c, tiles, ...at_, 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full: far_ < 1 });
      sheet.forEach((q, k) => { px[k] = (q & 0xffffff) === 0 ? 0 : (0xff000000 | (q & 0xffffff)) >>> 0; });
    } else {
      const tile = V.finish(KP.paint([{ v, on, x: eye[0], y: eye[1], z: eye[2] }], frame, { ...inks, expose: 1 }, 1, law));
      for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = j * W + i, a = tile.under[k], b = tile.over[k], ink = KP.WHICH[((j & 63) << 6) + (i & 63)] < (a >>> 24) ? b & 0xffffff : a & 0xffffff; px[(H - 1 - j) * W + i] = ink === 0 ? 0 : (0xff000000 | ink) >>> 0; }
    }
    let [light, lit] = [0, 0];
    for (const ink of px) if (ink !== 0) { lit += 1; light += 0.3 * (ink & 255) + 0.59 * ((ink >>> 8) & 255) + 0.11 * ((ink >>> 16) & 255); }
    const add = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = y * W + x, was = px[k] === 0 ? inks.ground : px[k]; px[k] = E.pixel(Math.min(255, (was & 255) + c[0]), Math.min(255, ((was >>> 8) & 255) + c[1]), Math.min(255, ((was >>> 16) & 255) + c[2])); };
    const out = R.newTold(), seen = Y.newSeen();
    /** What is left of light from so far off along a way: red, green, blue. */
    const left = (d, far) => { R.look(v, on, ...eye, ...d, 0.5, out, 1, { ...met, to: far }); const pass = [1, 1, 1]; for (let k = 0; k < out.n; k += 1) { Y.see(out.slab[k], inks.eye, seen); pass[0] *= seen.passR; pass[1] *= seen.passG; pass[2] *= seen.passB; } return pass; };
    let hidden = 0, there = 0;
    for (const q of [...stars, ...told().lamps.map((l) => ({ x: l.x, y: l.y, z: l.z, much: 1 + l.heat, hue: l.heat > 0.7 ? [0.8, 0.9, 1] : [1, 0.8, 0.6], sun: true }))]) {
      const d = [q.x - eye[0], q.y - eye[1], q.z - eye[2]], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
      if (z <= 0.01) continue;
      const [x, y] = [Math.round(W / 2 + ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z) * focal), Math.round(H / 2 - ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z) * focal)];
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const far = Math.hypot(...d), pass = left(d.map((c) => c / far), far), c = q.hue.map((h, i) => Math.round(225 * h * q.much * pass[i]));
      there += 1;
      if (Math.max(...c) < 14) { hidden += 1; continue; }
      add(x, y, c);
      if (q.sun === true && far < 3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) add(x + a, y + b, c);
    }
    // NEAR GRAINS AND WISPS: what the thin gas carries, each at a place of its own in the cloud, so they go by as you fly. Only where there is gas, and lit by what light there is.
    let grained = 0;
    if (grains > 0 && phase.inside > 0) {
      const airs = (x, y, z) => { R.look(v, on, x, y, z, f[0], f[1], f[2], 0.5, out, 1, { ...met, to: 0.03 }); let [r1, g1, b1] = [0, 0, 0]; for (let k = 0; k < out.n; k += 1) { Y.see(out.slab[k], { ...inks.eye, dusty: { natural: 0.0016, far: 0.0012, heat: 3.5 } }, seen); r1 += seen.r; g1 += seen.g; b1 += seen.b; } return [r1, g1, b1]; };
      const A = 0.03, N = 13, [ei, ej, ek] = eye.map((q) => Math.floor(q / A));
      for (let c = -N; c <= N; c += 1) for (let b = -N; b <= N; b += 1) for (let a = -N; a <= N; a += 1) {
        const [i, j, k] = [ei + a, ej + b, ek + c];
        if (hash(i, j, k, 1) > 0.4 * grains) continue;
        let [x, y, z] = [(i + hash(i, j, k, 2)) * A, (j + hash(i, j, k, 3)) * A, (k + hash(i, j, k, 4)) * A];
        const d = [x - eye[0], y - eye[1], z - eye[2]], deep = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], far = Math.hypot(...d);
        if (deep < 0.006 || far > A * N * 0.95) continue;
        const sx = W / 2 + ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / deep) * focal, sy = H / 2 - ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / deep) * focal;
        if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) continue;
        const c3 = airs(x, y, z), most = Math.max(...c3);
        if (most < 0.0006) continue;
        const show = phase.inside * smooth(0.006, 0.03, deep) * (1 - smooth(0.2, 0.36, far)), hue = c3.map((q) => q / most), bright = 26 + 130 * Math.min(1, Math.sqrt(most) * 3.2);
        if (hash(i, j, k, 6) > show) continue;
        grained += 1;
        const wisp = hash(i, j, k, 5) < 0.45;
        if (!wisp) { const wide = far < 0.05 ? 2 : 1; for (let q = 0; q < wide; q += 1) for (let o = 0; o < wide; o += 1) add(Math.round(sx) + q, Math.round(sy) + o, hue.map((h) => Math.round(h * bright))); continue; }
        // (A wisp: a streamer of thin gas, dense along its middle and thinning to nothing on every side: dots, no line.)
        const t = [hash(i, j, k, 7) - 0.5, hash(i, j, k, 8) - 0.5, hash(i, j, k, 9) - 0.5], long = 0.03 + 0.05 * hash(i, j, k, 10), broad = 0.0022 + 0.004 * hash(i, j, k, 14), way = norm(t), side = norm([way[1], -way[0], 0.3]);
        const steps = Math.min(700, Math.max(6, Math.round((long / deep) * focal * (broad / deep) * focal * 0.16)));
        for (let q = 0; q < steps; q += 1) {
          const e = hash(i + q, j, k, 15) - 0.5, r1 = (hash(i, j + q, k, 16) + hash(i, j, k + q, 17) + hash(i + q, j + q, k, 18) - 1.5) * broad * 1.6, r2 = (hash(i + q, j, k + q, 19) + hash(i, j + q, k + q, 20) - 1) * broad * 1.6, bend = 0.35 * long * Math.sin(e * 5 + 6 * hash(i, j, k, 11)), w = [0, 1, 2].map((m) => [x, y, z][m] + way[m] * e * long + side[m] * (bend + r1) + [side[1] * way[2] - side[2] * way[1], side[2] * way[0] - side[0] * way[2], side[0] * way[1] - side[1] * way[0]][m] * r2 - eye[m]), dz = w[0] * f[0] + w[1] * f[1] + w[2] * f[2];
          if (dz < 0.004 || hash(i + q, j, k, 12) > (1 - 4 * e * e) * 0.95) continue;
          add(Math.round(W / 2 + ((w[0] * r[0] + w[1] * r[1] + w[2] * r[2]) / dz) * focal), Math.round(H / 2 - ((w[0] * u[0] + w[1] * u[1] + w[2] * u[2]) / dz) * focal), hue.map((h) => Math.round(h * bright * 0.4)));
        }
      }
    }
    return { px, say: `${p.label}: ${off.toFixed(2)} off, sky ${(100 * (phase.sky ?? 0)).toFixed(0)}%, near ${phase.near.toFixed(2)}, inside ${phase.inside.toFixed(2)}; lit cells ${((100 * lit) / (W * H)).toFixed(0)}%, light ${(light / Math.max(1, lit)).toFixed(0)}, stars gone ${hidden} of ${there}, grains ${grained}` };
  };
  parentPort.on('message', (k) => { if (k < 0) process.exit(0); const t = Date.now(), { px, say } = draw(pictures[k]); parentPort.postMessage({ k, px, say: `${say}; ${((Date.now() - t) / 1000).toFixed(1)} s` }); });
  parentPort.postMessage({ k: -1 });
} else {
  const { OUT, told } = require('./cloud.cjs'), { png } = require('../NEBULAE/png.cjs');
  const hands = Math.min(pictures.length, Number(opt.hands ?? 4)), done = new Array(pictures.length);
  let [next, left] = [0, pictures.length], [laid, ff] = [0, null];
  if (opt.film !== undefined) {
    fs.mkdirSync(OUT, { recursive: true });
    const big = Number(opt.big ?? 2);
    ff = require('node:child_process').spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(opt.fps ?? 30), '-i', '-', '-vf', `scale=${W * big}:${Math.floor((H * big) / 2) * 2}:flags=neighbor`, '-c:v', 'libx264', '-crf', String(opt.crf ?? 20), '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, `${args[0]}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    ff.on('close', (code) => { console.log(`film ${args[0]}: ${pictures.length} pictures, ffmpeg ${code}`); process.exit(code); });
  }
  const said = told();
  for (let q = 0; q < hands; q += 1) {
    const w = new Worker(__filename, { workerData: { args, told: said } });
    w.on('error', (e) => { console.error(e); process.exit(1); });
    w.on('message', (m) => {
      if (m.k >= 0) { done[m.k] = m.px; if (ff === null || m.k % 15 === 0) console.log(`SEE ${m.say}`); left -= 1; }
      if (ff !== null) {
        for (; laid < pictures.length && done[laid] !== undefined; laid += 1) { const b = Buffer.alloc(W * H * 3); done[laid].forEach((c, i) => { const q = (c & 0xffffff) === 0 ? 0x050703 : c; b[i * 3] = q & 255; b[i * 3 + 1] = (q >>> 8) & 255; b[i * 3 + 2] = (q >>> 16) & 255; }); ff.stdin.write(b); done[laid] = null; }
        if (left === 0) { ff.stdin.end(); return; }
        w.postMessage(next < pictures.length ? next++ : -1);
        return;
      }
      if (left === 0) {
        fs.mkdirSync(OUT, { recursive: true });
        const ground = (0xff000000 | (5 << 16) | (7 << 8) | 3) >>> 0;
        png(path.join(OUT, `${args[0]}.png`), done, Number(opt.cols ?? 3), W, H, Number(opt.big ?? 2), ground);
        process.exit(0);
      }
      w.postMessage(next < pictures.length ? next++ : -1);
    });
  }
}
