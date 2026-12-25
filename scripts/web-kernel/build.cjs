/* Builds the five kernels of THE WEB IN DEPTH: kernel.c (the page's picture), points.c (the helper's), zoom.c (its strands and hairs), gather.c (its cloth: where it gathers, and what has met draws together) and weave.c (its woven leaves) into app/lib/backdrops/cyclical/. Needs clang and wasm-ld (Ubuntu: apt install clang lld): only for whoever changes them. node scripts/web-kernel/build.cjs */
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
for (const [c, ts, name, words, base] of [
  ['kernel.c', 'web-kernel.ts', 'KERNEL', "the kernel of its picture ({} bytes). MADE, not written: from `scripts/web-kernel/kernel.c` by `node scripts/web-kernel/build.cjs`.\n * What it does is `web-paint.ts`'s own `lay` and `ink`, four sums at a time.", 16384],
  ['points.c', 'web-points-kernel.ts', 'POINTS_KERNEL', "the kernel of its helper ({} bytes). MADE, not written: from `scripts/web-kernel/points.c` by `node scripts/web-kernel/build.cjs`.\n * What it does is `web-points.ts`'s own `pointsPlain`.", 16384],
  ['zoom.c', 'web-zoom-kernel.ts', 'ZOOM_KERNEL', "the kernel of its strands and hairs ({} bytes). MADE, not written: from `scripts/web-kernel/zoom.c` by `node scripts/web-kernel/build.cjs`.\n * What it does is told in `web-zoom.ts`.", 16384],
  ['gather.c', 'web-gather-kernel.ts', 'GATHER_KERNEL', "where its cloth gathers, and what has met draws together ({} bytes). MADE, not written: from `scripts/web-kernel/gather.c` by `node scripts/web-kernel/build.cjs`.\n * What it does is told in `web-gather.ts` and `web-hull.ts`.", 65536],
  ['weave.c', 'web-weave-kernel.ts', 'WEAVE_KERNEL', "the kernel of its woven cloths ({} bytes). MADE, not written: from `scripts/web-kernel/weave.c` (and `cloth.c` and `zoom.c`, which it holds) by `node scripts/web-kernel/build.cjs`.\n * What it does is told in `web-weave.ts`.", 16384],
]) {
  const out = path.join(os.tmpdir(), `web-kernel-${process.pid}.wasm`), from = path.join(__dirname, c);
  execFileSync('clang', ['--target=wasm32', '-msimd128', '-mbulk-memory', '-mnontrapping-fptoint', '-O3', '-ffp-contract=off', '-nostdlib', '-fvisibility=hidden', '-Wl,--no-entry', '-Wl,--export-dynamic', '-Wl,--import-memory', `-Wl,-z,stack-size=${c === 'weave.c' ? 65536 : 8192}`, `-Wl,--global-base=${base}`, '-Wl,--strip-all', '-Wl,--export=__heap_base', '-o', out, from], { stdio: 'inherit' });
  const code = fs.readFileSync(out); fs.rmSync(out);
  const sum = require('node:crypto').createHash('sha256').update((fs.readFileSync(from, 'utf8') + (c === 'weave.c' ? ['cloth.c', 'zoom.c'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('') : '')).replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
  const lines = code.toString('base64').match(/.{1,160}/g).map((l) => `  '${l}',`).join('\n');
  fs.writeFileSync(path.join(__dirname, '../../app/lib/backdrops/cyclical', ts), `/**\n * THE WEB IN DEPTH, ${words.replace('{}', code.length)}\n */\nexport const ${name}_OF = '${sum}';\nexport const ${name} = [\n${lines}\n].join('');\n`);
  console.log(`${c}: ${code.length} bytes`);
}
