// The ruler behind the windows (the backdrop's layer, as the readout's panes), each family named on a black tag so it reads on
// bright sky; the families not in view in a dimmed ink on that tag (still over 4.5:1), the one in view in full.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..', '..');
const edit = (rel, pairs) => {
  const f = path.join(root, rel);
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`anchor in ${rel}: ${a.slice(0, 70)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, s.replace(/\n/g, nl));
  console.log('ok', rel);
};
edit('app/components/backdrops/CyclicalReadout.tsx', [
  ['className="cyclical-ruler z-sky-label max-sm:hidden"', 'className="cyclical-ruler z-backdrop max-sm:hidden"'],
]);
edit('Temp/check-cyclical-readout.cjs', [
  ['class="cyclical-ruler z-sky-label max-sm:hidden"', 'class="cyclical-ruler z-backdrop max-sm:hidden"'],
]);
edit('app/globals.css', [
  [`/* SCALE-STRETCH M2, THE RULER: a dotted strip down the right edge, a tick per factor of ten from 120,000 LY to 300 M, the
   families named beside it, and a marker where the view's width is. Never takes a click. */`, `/* SCALE-STRETCH M2, THE RULER: a dotted strip down the right edge, a tick per factor of ten from 120,000 LY to 300 M, the
   families named beside it, and a marker where the view's width is. Behind the windows (the backdrop's layer, as the readout's
   panes): it is part of the sky, never over the site. Never takes a click. */`],
  [`  white-space: nowrap;
  color: var(--color-ink-bar);
  opacity: 0.55;
}

.cyclical-ruler-here {
  opacity: 1;
}`, `  white-space: nowrap;
  padding: 0 var(--spacing);
  background-color: var(--color-hardware);
  color: color-mix(in srgb, var(--color-ink-bar) 60%, var(--color-hardware));
}

.cyclical-ruler-here {
  color: var(--color-ink-bar);
}`],
]);
