// drive-cyclical: the = key pressed on until it dives (no arrow nudges: a nudge moves which dot is nearest the middle, and
// the key's zoom is read from that dot's galaxy, so it fell back to ~20 of 48 and the dive passed or failed by the hour).
const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
const crlf = fs.readFileSync(f, 'utf8').includes('\r\n');
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`      // The = key dives into the dot nearest the middle (push 2b; it was the one within 6 cells of it, a 1-in-15 chance at the
      // deepest zoom). None on the screen: the arrows pan the cosmos a little, then = again.
      let tries = 0;
      for (; tries < 8 && !inside(at); tries += 1) {
        await sky('ArrowLeft');
        await sleep(300);
        await sky('=');
        await sleep(1800);
        at = await meter();
      }`,
`      // The = key dives into the dot nearest the middle (push 2b). Its zoom is read from that dot's galaxy, so it takes 18 to 21
      // presses from the cosmos; the drive presses on until it dives. (No arrow between presses: a nudge changes which dot is
      // nearest, the zoom falls back to that one's, and the dive passed or failed by the hour: 9 of 21 cycles, 2026-12-13.)
      let tries = 0;
      for (; tries < 30 && !inside(at); tries += 1) {
        await sky('=');
        await sleep(1500);
        at = await meter();
      }`);
r("${tries > 0 ? ` (${tries} nudge${tries === 1 ? '' : 's'} to a dot)` : ''}", "${tries > 0 ? ` (${14 + tries} presses of =)` : ''}");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok', crlf);
