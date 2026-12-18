const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/great.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r('  thin: 0.5,', '  thin: 0.2,');
r('so about 40 at most run at once (Temp/cyclical/gl2/thin-share.cjs). */', 'so about 40 at most run at once: over 20 cycles\n   *  the worst is 37 at once, the median 25, at minute 23 to 28 (Temp/cyclical/gl2/thin-share2.cjs). Gas is the stand-in\n   *  "lit under ten minutes" until UV1c; when FORM\'s gas comes in, this share is set again. */');
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
const c = 'Temp/check-cyclical-great.cjs';
let t = fs.readFileSync(c, 'utf8');
const a = "  assert.ok(Math.abs(thinned - able * G.GREAT.thin)";
if (t.split(a).length !== 2) throw new Error('anchor');
t = t.replace(a, `  // GALAXY-LIFE 19 (Luke T1): thinned so about 40 at most run at once. Cycle 336 is the busiest of the 20 (thin-share2.cjs).
  {
    const busy = G.keptOf(G.meetingsOf(cycleOf(336)), 'gassy');
    let most = 0; let at = 0;
    for (let s = 0; s <= 240; s += 1) { const f = s / 240; let on = 0; for (const m of busy) if (m.start <= f && m.end > f) on += 1; if (on > most) { most = on; at = f; } }
    assert.ok(most <= 40 && most >= 20, \`the busiest cycle has about 40 at most under way at once (\${most})\`);
    assert.ok(at * 60 >= 20 && at * 60 <= 32, \`its busiest minute falls near the half hour, after the turn of the gaps (minute \${Math.round(at * 60)})\`);
  }
` + a);
fs.writeFileSync(c, t);
console.log('ok');
