/** Who jumps in check-dwarfs' "it swells, never blinks" (its own five seconds and more): node Temp/red-glow/dwarf-jump.cjs */
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'check-dwarfs.cjs');
let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const at = text.indexOf('  // swell: at its own pace');
if (at < 0) throw new Error('no swell');
text = `${text.slice(0, at)}  { const c = s.state.cycle; let jumps = 0, lights = 0, worst = 0; const from = 0.45 + 60 / 3600, to = from + 60 / 3600;
    for (let i = 0; i < c.matter.n; i += 1) if (dwarf(i) && c.ignite[i] >= from && c.ignite[i] < to) lights += 1;
    let last = s.frame(t0 + 60_000);
    for (let k = 1; k <= 600; k += 1) { const next = s.frame(t0 + 60_000 + k * 100);
      for (const [i, look] of next) { const l = last.get(i); if (!dwarf(i) || !l || l.was !== look.was) continue; const by = Math.abs(luma(look.ink) - luma(l.ink)); worst = Math.max(worst, by); if (by < 18) continue; jumps += 1; if (jumps <= 12) console.log(\`JUMP \${by.toFixed(0)} at \${(k / 10).toFixed(1)} s: dot \${i}, lit \${((c.ignite[i] - from) * 3600).toFixed(2)} s after the start, left \${s.state.rails.potential[i]}, burning \${s.state.rails.friction[i].toFixed(5)}\`); }
      last = next; }
    console.log(\`JUMPS \${jumps} in a minute; \${lights} dwarfs light in it; the furthest \${worst.toFixed(1)}\`); process.exit(0); }
${text.slice(at)}`;
const to = path.join(__dirname, '..', 'check-dwarfs-jump.tmp.cjs');
fs.writeFileSync(to, text);
const ran = require('node:child_process').spawnSync(process.execPath, [to], { encoding: 'utf8' });
fs.rmSync(to);
console.log((ran.stdout + ran.stderr).split('\n').filter((l) => /JUMP|Error/.test(l)).join('\n'));
