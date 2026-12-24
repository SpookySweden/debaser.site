const fs = require('fs'); let s = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n');
const put = (a, b) => { if (s.split(a).length !== 2) throw new Error('not there once: ' + a.slice(0, 80)); s = s.replace(a, () => b); };
put("const K = require('./kit.cjs');\n", "const K = require('./kit.cjs');\n// (TIMING COPY, `--split`: where a picture's time goes, on both sides; its clocks cost a little, so its times are not the verdict's.)\nconst SPLIT = process.argv.includes('--split');\nconst { watchOf } = require('./split-mod.cjs');\n");
put("  const L = K.open({ on });\n", "  const L = K.open({ on });\n  const watch = SPLIT ? watchOf((name) => L.of(name), require('node:path').join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus')) : null;\n");
put("return { on, L, p, k: K.nearest(p)[0].k };", "return { on, L, p, watch, k: K.nearest(p)[0].k };");
put("const { p } = both[n]; const t = ms(() => { p.step(); p.draw(); });", "const { p, watch } = both[n]; if (watch !== null) watch.begin(); const t = ms(() => { p.step(); p.draw(); }); if (watch !== null) { watch.end(t); if (round === 59) watch.fresh(); }");
put("  const say = took.map(", "  if (SPLIT) both.forEach(({ on, watch }) => watch.tell(`${name}, ${on ? 'the hole far' : 'today'}`));\n  const say = took.map(");
fs.writeFileSync(process.argv[3], s);
