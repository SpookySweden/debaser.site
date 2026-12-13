const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/rails.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, b); };
r(`    unit: (2 * holes.length) / n,
  };
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) railInto(s, r * cols + c, ((c + 0.5) / cols) * W, ((r + 0.5) / rows) * H, push, amp);`,
`    unit: (2 * holes.length) / n,
    ignite: new Float32Array(n),
  };
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) railInto(s, r * cols + c, ((c + 0.5) / cols) * W, ((r + 0.5) / rows) * H, push, amp);
  // GL2a: when each patch's galaxy lights, by the dots' own rule (a knot or thread first, a sheet later, a void late or never),
  // on a stream of its own by patch, so the same at every DETAIL.
  const lights = seeded(hash(CYCLICAL_SEED, 13, cycle.u, cycle.n));
  for (let i = 0; i < n; i += 1) {
    const r = lights();
    const second = timeOfGrowth(s.d2[i]) + LAG;
    const first = timeOfGrowth(s.d1[i]) + LAG;
    s.ignite[i] = second <= STILL_FROM ? Math.max(IGNITE.from, second + 0.01) + IGNITE.knot * r
      : first <= STILL_FROM ? Math.max(IGNITE.from, first + 0.02) + IGNITE.sheet * r
      : r < 0.3 ? Infinity : IGNITE.void + IGNITE.voidSpread * lights();
  }`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
