// Card 1's bar in app/globals.css: the ASKED slider with LIVE's tick, RUNNING's amber, FRAME's little bar. Tokens only.
const fs = require('fs');
const f = process.argv[2] || 'app/globals.css';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const anchor = `.sandbox-gap {
  flex: 1 1 0;
}
`;
if (s.split(anchor).length !== 2) throw new Error('anchor');
s = s.replace(anchor, anchor + `
/* Card 1, THE SPEED SELECTOR: ASKED's slider (powers of ten of world time a second) with LIVE's tick where the shared pace is;
   RUNNING in amber when the machine falls short; FRAME's little bar against twice the budget, filled to the frame's share. */
.sandbox-speed {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.sandbox-pace {
  width: calc(var(--spacing) * 48);
  accent-color: var(--color-ink-bar);
  cursor: ew-resize;
}

.sandbox-live-tick {
  position: absolute;
  top: 0;
  bottom: 0;
  border-left: var(--border-width-line) dotted var(--color-ink-bar);
  pointer-events: none;
}

.sandbox-short {
  color: var(--dye-amber);
}

.sandbox-frame-bar {
  display: inline-block;
  width: calc(var(--spacing) * 8);
  height: var(--spacing);
  margin-left: var(--spacing);
  border: var(--border-width-line) solid var(--color-ink-bar);
  vertical-align: middle;
}

.sandbox-frame-bar > span {
  display: block;
  height: 100%;
  background: var(--color-ink-bar);
}

.sandbox-frame-bar[data-over='true'] > span {
  background: var(--dye-amber);
}
`);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok', f);
