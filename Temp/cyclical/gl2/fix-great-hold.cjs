// GL2b: great.ts to the corrected hold rule (GALAXY-LIFE 18.6; count2.cjs's countCycle), keep 0.1 by lot with every B.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/great.ts';
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`not once: ${a.slice(0, 90)}`);
  s = s.replace(a, b);
};

r(` * GL2b THE GREAT MEETINGS (GALAXY-LIFE.md section 12; the count that fixed the finder is \`Temp/cyclical/gl2/count.cjs\`, GL2a).
 * Two live galaxies that COME within \`reach\` of each other and stay there until one is taken or POINT B are a true meeting.`,
` * GL2b THE GREAT MEETINGS (GALAXY-LIFE.md sections 12 and 18; the finder is held to \`Temp/cyclical/gl2/count2.cjs\`, GL2a2).
 * Two live galaxies that COME within \`reach\` of each other and hold within \`outAt\` times it for the meeting's own length
 * (section 18.6, THINK OMEGA-STRUCTURE 2026-12-13: not "until one is taken") are a true meeting; then the lighter has merged.`);

r(`  /** Which meetings the hour shows. NOT settled (a design question to Luke): 'all' until it is. */
  keep: 'all' as KeepPolicy,`,
`  /** A meeting holds while the pair stays within this many reaches (in at 1, out beyond 1.5: an edge wobble is not two). */
  outAt: 1.5,
  /** Which meetings the hour shows (Luke 2026-12-13, "show me" the rules; working default 18.6): a share of 0.1 by lot, and
   *  every B. A fraction under 1 is a share; 1 or more a count a cycle. */
  keep: 0.1 as KeepPolicy,`);

r(`  const reachTrue = reach * spacing;`, `  const reachTrue = reach * spacing;
  const holdTrue = reachTrue * GREAT.outAt;`);
r(`  let pairHi = new Int32Array(capacity);`, `  let pairHi = new Int32Array(capacity);
  let pairIn = new Uint8Array(capacity);`);
r(`  let prevWith = new Int32Array(capacity);`, `  let prevWith = new Int32Array(capacity);
  let curIn = new Uint8Array(capacity);
  let prevIn = new Uint8Array(capacity);
  const merged = new Uint8Array(n);`);
r(`  const mostCells = Math.max(1, Math.floor(W / (reachTrue / widest))) * Math.max(1, Math.floor(H / (reachTrue / widest)));`,
  `  const mostCells = Math.max(1, Math.floor(W / (holdTrue / widest))) * Math.max(1, Math.floor(H / (holdTrue / widest)));`);

r(`  const close = (m: Open, end: number, taken: boolean): void => {
    busy[m.i] = 0;
    busy[m.j] = 0;
    if (!taken) flybys += 1;
    else if (!m.fit) unfit += 1;
    else done.push({ i: m.i, j: m.j, start: m.start, end, len: m.start >= GREAT.shortFrom ? GREAT.short : GREAT.long, tally: m.tally, place: PLACE_IDS[m.place], major: m.major });
  };`,
`  const lenAt = (f: number): number => (f >= GREAT.shortFrom ? GREAT.short : GREAT.long);
  const close = (m: Open, held: boolean): void => {
    busy[m.i] = 0;
    busy[m.j] = 0;
    if (!held) {
      flybys += 1;
      return;
    }
    const len = lenAt(m.start);
    // The lighter (by pull; the second on a tie) has merged into the other: it meets nobody again.
    merged[WEIGHT[places.kind[m.i]] < WEIGHT[places.kind[m.j]] ? m.i : m.j] = 1;
    done.push({ i: m.i, j: m.j, start: m.start, end: m.start + len, len, tally: m.tally, place: PLACE_IDS[m.place], major: m.major });
  };`);

r(`    const cellSize = reachTrue / width;`, `    const cellSize = holdTrue / width;`);
r(`    const limit = reachTrue;
    const w2 = width * width;
    const sure = limit * limit * (1 - 1e-9); // under this squared true distance a pair is surely in; over \`unsure\`, surely out;
    const unsure = limit * limit * (1 + 1e-9); // between, the hypot decides (the count's own sum)`,
`    const limit = holdTrue;
    const w2 = width * width;
    const sure = limit * limit * (1 - 1e-9); // under this squared true distance a pair is surely in; over \`unsure\`, surely out;
    const unsure = limit * limit * (1 + 1e-9); // between, the hypot decides (the count's own sum)
    const inSure = reachTrue * reachTrue * (1 - 1e-9); // the same for the reach itself (in at 1)
    const inUnsure = reachTrue * reachTrue * (1 + 1e-9);`);
r(`              if (used === capacity) {
                capacity *= 2;
                pairLo = grown(pairLo, capacity);
                pairHi = grown(pairHi, capacity);
              }`,
`              if (used === capacity) {
                capacity *= 2;
                pairLo = grown(pairLo, capacity);
                pairHi = grown(pairHi, capacity);
                pairIn = grown(pairIn, capacity);
              }
              pairIn[used] = sd < inSure ? 1 : sd > inUnsure ? 0 : Math.hypot(dx, dy) * width <= reachTrue ? 1 : 0;`);
r(`    if (curWith.length < used) curWith = new Int32Array(used * 2);
    for (let a = 0; a < n; a += 1) fillAt[a] = curStart[a];
    for (let q = 0; q < used; q += 1) {
      const at = fillAt[pairLo[q]]++;
      curWith[at] = pairHi[q];
    }`,
`    if (curWith.length < used) {
      curWith = new Int32Array(used * 2);
      curIn = new Uint8Array(used * 2);
    }
    for (let a = 0; a < n; a += 1) fillAt[a] = curStart[a];
    for (let q = 0; q < used; q += 1) {
      const at = fillAt[pairLo[q]]++;
      curWith[at] = pairHi[q];
      curIn[at] = pairIn[q];
    }`);

r(`    // Those that ended: left reach, or taken by a hole.
    for (const [key, m] of open) {
      if (isIn(curStart, curWith, m.i, m.j)) continue;
      open.delete(key);
      close(m, f, p.gone[m.i] === 1 || p.gone[m.j] === 1);
    }`,
`    // The open ones: held within outAt x reach to their own length (a meeting), or left first (a flyby).
    for (const [key, m] of open) {
      const holds = p.gone[m.i] === 0 && p.gone[m.j] === 0 && isIn(curStart, curWith, m.i, m.j);
      if (holds && f < m.start + lenAt(m.start)) continue;
      open.delete(key);
      close(m, holds);
    }`);

r(`        if (curStart[a] === curStart[a + 1] || busy[a] === 1) continue;
        tick += 1;
        for (let q = prevStart[a]; q < prevStart[a + 1]; q += 1) stamp[prevWith[q]] = tick;
        for (let q = curStart[a]; q < curStart[a + 1]; q += 1) {
          const b = curWith[q];
          if (stamp[b] !== tick && busy[b] === 0) fresh.push({ a, b, d: Math.hypot(near(p.x[b] - p.x[a], W), near(p.y[b] - p.y[a], H)) * width });
        }`,
`        if (curStart[a] === curStart[a + 1] || busy[a] === 1 || merged[a] === 1) continue;
        tick += 1;
        for (let q = prevStart[a]; q < prevStart[a + 1]; q += 1) if (prevIn[q] === 1) stamp[prevWith[q]] = tick;
        for (let q = curStart[a]; q < curStart[a + 1]; q += 1) {
          const b = curWith[q];
          if (curIn[q] === 1 && stamp[b] !== tick && busy[b] === 0 && merged[b] === 0) fresh.push({ a, b, d: Math.hypot(near(p.x[b] - p.x[a], W), near(p.y[b] - p.y[a], H)) * width });
        }`);

r(`      for (const { a, b } of fresh) {
        if (busy[a] === 1 || busy[b] === 1) continue;
        busy[a] = 1;`,
`      for (const { a, b } of fresh) {
        if (busy[a] === 1 || busy[b] === 1) continue;
        // It must fit: end before either galaxy is taken (one that cannot is the hole's own gathering).
        if (f + lenAt(f) > Math.min(rails.swallow[a], rails.swallow[b])) {
          unfit += 1;
          continue;
        }
        busy[a] = 1;`);
r(`          major: Math.min(WEIGHT[ka], WEIGHT[kb]) / Math.max(WEIGHT[ka], WEIGHT[kb]) >= 1 / 3,
          fit: f + len <= Math.min(rails.swallow[a], rails.swallow[b]),
        });`,
`          major: Math.min(WEIGHT[ka], WEIGHT[kb]) / Math.max(WEIGHT[ka], WEIGHT[kb]) >= 1 / 3,
        });`);
r(`        const len = f >= GREAT.shortFrom ? GREAT.short : GREAT.long;
        open.set(`, `        open.set(`);
r(`    [prevWith, curWith] = [curWith, prevWith];`, `    [prevWith, curWith] = [curWith, prevWith];
    [prevIn, curIn] = [curIn, prevIn];`);
r(`  for (const m of open.values()) close(m, GREAT.until, true); // held to POINT B`,
  `  // Any still open at POINT B never reached its own length: not a meeting (nor a flyby).`);
r(`type Open = { i: number; j: number; start: number; tally: Tally; place: number; major: boolean; fit: boolean };`,
  `type Open = { i: number; j: number; start: number; tally: Tally; place: number; major: boolean };`);

fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
