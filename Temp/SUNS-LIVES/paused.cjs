/** What of the sparkle moves in the laws' paused sky (0.72/burning/gulf): its own numbers at the first and last picture of the pause. On a computer of its own: it changes the files. node Temp/SUNS-LIVES/paused.cjs */
const fs = require('node:fs'), { spawnSync } = require('node:child_process');
const put = (file, a, b) => { const was = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); if (!was.includes(a)) throw new Error(`not there: ${a}`); fs.writeFileSync(file, was.replace(a, b)); };
put('app/lib/backdrops/cyclical/sparkle-hookup.ts', '      return points;\n    });', "      let sum = 0, white = 0; for (let i = 0; i < points.n; i += 1) { sum += points.light[i]; white += points.white[i]; }\n      (globalThis as unknown as { __sp: unknown }).__sp = [`pace ${fresh.pace.toFixed(3)}`, `f ${fresh.f.toFixed(7)}`, `minutes ${fresh.minutes}`, `up ${up.toFixed(3)}`, `n ${points.n}`, `light ${sum.toFixed(3)}`, `white ${white}`].join(' ');\n      return points;\n    });");
const T = 'Temp/omega-laws/thread.cjs';
put(T, '    const a = K.pixels.slice();\n    for (let k = 0; k < frames; k += 1) {\n      one();\n', "    const a = K.pixels.slice();\n    const cam = () => { const c = st().galaxy?.camera ?? {}; return `cam ${[c.x, c.y, c.z, c.yaw, c.pitch].map((v) => Number(v).toFixed(5)).join(',')}`; };\n    const notes = [`START ${globalThis.__sp} ${cam()}`];\n    for (let k = 0; k < frames; k += 1) {\n      one();\n      if (k % 60 === 59) { L.draw(v); notes.push(`AT ${k + 1} ${globalThis.__sp} ${cam()}`); }\n");
const law = fs.readFileSync(T, 'utf8'), told = law.replace(/(return \{ cells: n, percent: [^\n]*?), came \};/, '$1, came: notes.join(" ## ") };');
if (told === law) throw new Error('the law reads otherwise');
fs.writeFileSync(T, told);
const said = String(spawnSync(process.execPath, ['Temp/check-omega-laws.cjs', '--shard', '1/4', '--all'], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout);
for (const l of said.split('\n').filter((q) => /(0\.45|0\.72)\/burning\/gulf\/still/.test(q))) console.log(`PAUSED ${l.replace(/ ## /g, '\nPAUSED    ')}`);
