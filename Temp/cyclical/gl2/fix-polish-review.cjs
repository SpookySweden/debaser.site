const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/darkmatter.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`    if (hand !== undefined && hand.bloomed && hand.since < OPENING.handover) hand.since += 1;`,
  `    // The hand-over's frames count only after the flight (a scrub back into the flight must not spend them).
    if (glows === null && hand !== undefined && hand.bloomed && hand.since < OPENING.handover) hand.since += 1;`);
r(`        // The flight's preview: a square is shown only once its place's glow has come up to its own luck.
        if (glows !== null && ((luck >>> 4) & 4095) / 4096 >= glows[pour.owner[g]]) continue;`,
  `        // Whose ink: near a border, by its own luck, the other place's.
        const whose = ((luck >>> 24) & 255) < pour.blend[g] ? pour.other[g] : pour.owner[g];
        // The flight's preview: a square is shown only once the glow of the place whose ink it is has come up to its own luck.
        if (glows !== null && ((luck >>> 4) & 4095) / 4096 >= glows[whose]) continue;`);
r(`        const whose = ((luck >>> 24) & 255) < pour.blend[g] ? pour.other[g] : pour.owner[g];
        pixels[c] = had`, `        pixels[c] = had`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
