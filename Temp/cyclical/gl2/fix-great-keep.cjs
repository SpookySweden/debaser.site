const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/great.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`  const count = Math.max(0, Math.floor(policy));
  if (count >= meetings.length) return meetings;`,
`  // A share (under 1): each kept by its own lot, and every B (a meeting that lights its galaxies is great: 18.5, 18.6).
  if (policy < 1) return meetings.filter((m) => m.tally === 'B' || luck(m) < policy);
  const count = Math.max(0, Math.floor(policy));
  if (count >= meetings.length) return meetings;`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
