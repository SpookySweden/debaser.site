/* Builds the kernels of THE LIFE OF THE SHAPE into app/lib/backdrops/cyclical/. Needs clang and wasm-ld, only for whoever changes them: node scripts/life-kernel/build.cjs (the flags are scripts/web-kernel/build.cjs's own) */
'use strict';
const { execFileSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
for (const [c, ts, name, words] of [
  ['round.c', 'life-round-kernel.ts', 'ROUND_KERNEL', 'the round whole\'s sums'],
  ['cast.c', 'life-cast-kernel.ts', 'LIFE_CAST_KERNEL', 'its picture'],
]) {
  const from = path.join(__dirname, c); if (!fs.existsSync(from)) continue; const out = path.join(os.tmpdir(), `life-kernel-${process.pid}.wasm`);
  execFileSync('clang', ['--target=wasm32', '-msimd128', '-mbulk-memory', '-mnontrapping-fptoint', '-O3', '-ffp-contract=off', '-nostdlib', '-fvisibility=hidden', '-Wl,--no-entry', '-Wl,--export-dynamic', '-Wl,--import-memory', '-Wl,-z,stack-size=16384', '-Wl,--strip-all', '-Wl,--export=__heap_base', '-o', out, from], { stdio: 'inherit' });
  const code = fs.readFileSync(out); fs.rmSync(out); const sum = require('node:crypto').createHash('sha256').update(fs.readFileSync(from, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16), lines = code.toString('base64').match(/.{1,160}/g).map((l) => `  '${l}',`).join('\n');
  fs.writeFileSync(path.join(__dirname, '../../app/lib/backdrops/cyclical', ts), `/**\n * THE LIFE OF THE SHAPE, ${words} (${code.length} bytes). MADE, not written: from \`scripts/life-kernel/${c}\` by \`node scripts/life-kernel/build.cjs\`.\n */\nexport const ${name}_OF = '${sum}';\nexport const ${name} = [\n${lines}\n].join('');\n`); console.log(`${c}: ${code.length} bytes`);
}
