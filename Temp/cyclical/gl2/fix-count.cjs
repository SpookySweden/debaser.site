const fs = require('fs');
const f = 'Temp/cyclical/gl2/count.cjs';
let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, b); };
r(" * A true meeting: two live galaxies within `reach` of each other, measured in TRUE distance (section 6.4: the comoving gap\n * times widthAt(f), OUT AND BACK), staying within it until one is taken or POINT B. One that leaves reach first is a flyby.",
  " * A true meeting: two live galaxies that COME within `reach` of each other (not within it the step before), measured in TRUE\n * distance (section 6.4: the comoving gap times widthAt(f), OUT AND BACK), staying within it until one is taken or POINT B;\n * one that leaves reach first is a flyby. A galaxy is in one meeting at a time (a merger takes one partner at a time: a knot\n * of 31 is not 465 collisions), the nearest free pairs matched first.");
r("  const met = REACHES.map(() => ({ open: new Map(), done: [] }));", "  const met = REACHES.map(() => ({ open: new Map(), done: [], before: null, busy: new Uint8Array(N) }));");
r(`              for (let r = 0; r < REACHES.length; r += 1) if (d <= REACHES[r] * SPACING) within[r].add(i * N + j);`,
  `              for (let r = 0; r < REACHES.length; r += 1) if (d <= REACHES[r] * SPACING) within[r].set(i * N + j, d);`);
r("    const within = REACHES.map(() => new Set());", "    const within = REACHES.map(() => new Map());");
r(`      const { open, done } = met[r];
      for (const key of within[r]) {
        if (open.has(key)) continue;
        const i = Math.floor(key / N);
        const j = key % N;`,
`      const m0 = met[r];
      const { open, done, busy } = m0;
      // Those that ended: left reach (a flyby, or taken by a hole).
      for (const [key, m] of open) {
        if (within[r].has(key) && P.gone[m.i] === 0 && P.gone[m.j] === 0) continue;
        open.delete(key);
        m.end = f;
        m.taken = P.gone[m.i] === 1 || P.gone[m.j] === 1;
        busy[m.i] = 0;
        busy[m.j] = 0;
        done.push(m);
      }
      // The pairs that came within reach this step, nearest first, each galaxy into one meeting.
      const fresh = m0.before === null ? [] : [...within[r]].filter(([key]) => !m0.before.has(key)).sort((a, b) => a[1] - b[1]);
      m0.before = within[r];
      for (const [key] of fresh) {
        const i = Math.floor(key / N);
        const j = key % N;
        if (busy[i] === 1 || busy[j] === 1) continue;
        busy[i] = 1;
        busy[j] = 1;`);
r(`        open.set(key, { i, j, start: f, tally, place: PLACE[Math.max(pl.place[i], pl.place[j])], major });
      }
      for (const [key, m] of open) {
        if (within[r].has(key)) continue;
        open.delete(key);
        // Left reach: taken (a true meeting, ended by its hole) or still both live (a flyby).
        m.end = f;
        m.taken = P.gone[m.i] === 1 || P.gone[m.j] === 1;
        done.push(m);
      }`, `        open.set(key, { i, j, start: f, tally, place: PLACE[Math.max(pl.place[i], pl.place[j])], major });
      }`);
r("    all[r].push(...trueOnes.map((m) => ({ ...m, cycle: n })));", "    for (const m of trueOnes) all[r].push({ ...m, cycle: n });");
fs.writeFileSync(f, s);
console.log('ok');
