/*
 * INSIDE A STORM's bench: the sky's own code in plain node, no browser, at Luke's grid (600 x 323), in the site's own dyes. Shared by look.cjs, film.cjs
 * and Temp/check-omega-inside-storm.cjs. `compile(dir)`: this tree compiled into `Temp/storm-inside/out/<dir>`; `open(OUT, place)`: a sky at a place.
 */
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ROOT = path.join(__dirname, '..', '..');

function compile(name = 'tree', src = ROOT) {
  const out = path.join(ROOT, 'Temp/storm-inside/out', name);
  fs.rmSync(out, { recursive: true, force: true });
  const files = ['cyclical/dive', 'cyclical/def', 'engine', 'knobs'].map((f) => path.join(src, `app/lib/backdrops/${f}.ts`));
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), ...files, '--outDir', out, '--rootDir', path.join(src, 'app/lib'), '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
  if (r.stdout.trim() !== '') console.log(r.stdout.slice(0, 3000));
  return path.join(out, 'backdrops');
}

/** The files changed since, put into a compiled copy again (a second, not half a minute). */
function touch(OUT, ...names) {
  const ts = require(path.join(ROOT, 'node_modules/typescript'));
  for (const name of names) fs.writeFileSync(path.join(OUT, `${name}.js`), ts.transpileModule(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops', `${name}.ts`), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText);
}

/** The site's own dyes, read from its token file. */
function dyes(E) {
  const css = cp.execSync('git grep -hE -- "--dye-[a-z-]+: *#" -- "app/**/*.css" "app/*.css"', { cwd: ROOT, encoding: 'utf8' });
  const out = {};
  for (const m of css.matchAll(/--dye-([a-z-]+): *(#[0-9a-f]+)/gi)) if (out[m[1]] === undefined) out[m[1]] = E.pixelFromHex(m[2]);
  return out;
}

function png(file, pixels, w, h, scale = 1, ground = 0) {
  const [W, H] = [w * scale, h * scale];
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const c = pixels[((y / scale) | 0) * w + ((x / scale) | 0)] || ground;
      const o = y * (W * 3 + 1) + 1 + x * 3;
      raw[o] = c & 255;
      raw[o + 1] = (c >>> 8) & 255;
      raw[o + 2] = (c >>> 16) & 255;
    }
  }
  const crcOf = (b) => zlib.crc32(b);
  const chunk = (type, data) => {
    const b = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crcOf(b) >>> 0);
    return Buffer.concat([len, b, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0);
  head.writeUInt32BE(H, 4);
  head.set([8, 2, 0, 0, 0], 8);
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/** A sky at a place (galaxy seed, sun, planet), ten seconds in. */
function open(OUT, [seed, system, planet], changes = {}) {
  const { sky, loadOf, sceneAt } = require('../weather/place.cjs');
  const { engine, values, env } = sky(OUT, changes);
  const E = require(path.join(OUT, 'engine.js'));
  const s = engine.init(env, values);
  engine.action(s, loadOf(sceneAt(seed, system, planet)), values, env);
  const palette = dyes(E);
  const pixels = new Uint32Array(env.w * env.h);
  const at = {
    s, engine, values, env, palette, pixels,
    run: (n, v = values, each = null) => { for (let k = 0; k < n; k += 1) { engine.step(s, v, env); if (each) each(k); } },
    draw: (v = values, e = env) => { engine.render(s, v, pixels, palette, e); return pixels; },
    act: (a) => engine.action(s, a, values, env),
  };
  return at;
}
module.exports = { ROOT, compile, touch, dyes, open, png };
