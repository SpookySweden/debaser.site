const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/great.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`  /** Which meetings the hour shows (Luke 2026-12-13, "show me" the rules; working default 18.6): a share of 0.1 by lot, and
   *  every B. A fraction under 1 is a share; 1 or more a count a cycle. */
  keep: 0.1 as KeepPolicy,`,
`  /** Which meetings get the full show (Luke 2026-12-13, to the T1 sheet: "Big and gassy, thinned (Recommended)"): 'gassy' is
   *  18.5's rule (the lighter at least a spiral, one of the two lit under \`gas\`; every B), thinned by \`thin\`. The others:
   *  'all'; 'early'; a fraction under 1, a share by lot (every B kept); 1 or more, a count a cycle. */
  keep: 'gassy' as KeepPolicy,
  /** "Still has gas": the younger of the two lit for under this (shares of the cycle: ten minutes). */
  gas: 10 / 60,
  /** The one seeded share that thins the gassy ones (every B stays), so about 40 at most run at once (Temp/cyclical/gl2/thin-share.cjs). */
  thin: 0.5,`);
r(`export type KeepPolicy = 'all' | 'early' | number;`, `export type KeepPolicy = 'all' | 'early' | 'gassy' | number;`);
r(`  tally: Tally;
  place: PlaceId;
  major: boolean;
};`, `  tally: Tally;
  place: PlaceId;
  major: boolean;
  /** The lighter's kind (0 dwarf, 1 spiral, 2 giant), and how long the younger had been lit when they met (shares of the cycle). */
  lighter: number;
  youngest: number;
};`);
r(`type Open = { i: number; j: number; start: number; tally: Tally; place: number; major: boolean };`,
  `type Open = { i: number; j: number; start: number; tally: Tally; place: number; major: boolean; lighter: number; youngest: number };`);
r(`    done.push({ i: m.i, j: m.j, start: m.start, end: m.start + len, len, tally: m.tally, place: PLACE_IDS[m.place], major: m.major });`,
  `    done.push({ i: m.i, j: m.j, start: m.start, end: m.start + len, len, tally: m.tally, place: PLACE_IDS[m.place], major: m.major, lighter: m.lighter, youngest: m.youngest });`);
r(`          major: Math.min(WEIGHT[ka], WEIGHT[kb]) / Math.max(WEIGHT[ka], WEIGHT[kb]) >= 1 / 3,
        });`, `          major: Math.min(WEIGHT[ka], WEIGHT[kb]) / Math.max(WEIGHT[ka], WEIGHT[kb]) >= 1 / 3,
          lighter: Math.min(ka, kb),
          youngest: f - Math.max(rails.ignite[a], rails.ignite[b]),
        });`);
r(`  if (policy === 'early') {`, `  if (policy === 'gassy') {
    const gassy = (m: Meeting): boolean => m.tally === 'A' && m.lighter >= 1 && m.youngest < GREAT.gas;
    return meetings.filter((m) => m.tally === 'B' || (gassy(m) && luck(m) < GREAT.thin));
  }
  if (policy === 'early') {`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
