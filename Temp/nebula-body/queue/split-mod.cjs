/*
 * WHERE A PICTURE'S TIME GOES (NEBULA BODY's stopwatch, out of roll-split.cjs): every drawer of a loaded tree by itself, what it calls taken off it.
 *   const watch = watchOf((name) => L.of(name), dir)      `dir`: the tree's app/lib/backdrops/starfieldplus
 *   watch.begin(); draw(); watch.end(ms)                  per picture      watch.tell('name')      prints and starts afresh
 * Whatever is called over 40 times a picture goes back to itself (the clock would cost more than it) and counts with its caller.
 */
const fs = require('node:fs');
const now = () => Number(process.hrtime.bigint()) / 1e6;
const WHICH = /^(draw-.*|grand|nightsky|starsky|galaxy|heart|heartveil|portrait|shellnear|nebulae|new-stars|jets|inside|around|quiet|moments|lensing|bloom|body|bodies|giant|giants|suns|flights|faraway|framing|in-view)\.ts$/;
function watchOf(of, dir) {
  let stack = [], at = 0, own = new Map(), all = [], calls = new Map(), n = 0;
  const off = new Set(), modules = [];
  const tick = () => { const t = now(), top = stack[stack.length - 1]; if (top !== undefined) own.set(top, (own.get(top) ?? 0) + t - at); at = t; };
  const push = (name) => { tick(); stack.push(name); }, pop = () => { tick(); stack.pop(); };
  for (const f of fs.readdirSync(dir).filter((x) => WHICH.test(x))) {
    const short = f.replace('.ts', '');
    const m = of(`starfieldplus/${short}`);
    for (const name of Object.keys(m)) {
      const was = m[name];
      if (typeof was !== 'function' || /^class/.test(Function.prototype.toString.call(was))) continue;
      const label = `${short}.${name}`;
      try {
        m[name] = function (...a) {
          if (stack.length === 0) return was.apply(this, a);
          calls.set(label, (calls.get(label) ?? 0) + 1);
          push(label);
          let r;
          try { r = was.apply(this, a); } finally { pop(); }
          if (r === null || typeof r !== 'object' || typeof r['next'] !== 'function' || typeof r[Symbol.iterator] !== 'function') return r;
          return (function* () { for (;;) { push(label); let q; try { q = r['next'](); } finally { pop(); } if (q.done) return q.value; yield q.value; } })();
        };
        m[name].back = () => { m[name] = was; };
      } catch { /* (a name that can't be set is left as it is) */ }
    }
    modules.push([short, m]);
  }
  return {
    begin: () => { own = new Map(); push('everything else'); },
    end: (ms) => {
      pop();
      n += 1;
      if (n % 5 === 0) { for (const [f, m] of modules) for (const name of Object.keys(m)) if ((calls.get(`${f}.${name}`) ?? 0) > 200 && m[name].back) { m[name].back(); off.add(`${f}.${name}`); } calls.clear(); }
      all.push([ms, own]);
    },
    fresh: () => { all = []; },
    tell: (title) => {
      const v = [...all].sort((a, b) => a[0] - b[0]), slow = v.slice(Math.floor(v.length * 0.9)), usual = v.slice(Math.floor(v.length * 0.3), Math.floor(v.length * 0.7));
      const mean = (l) => { const by = new Map(); for (const [, m] of l) for (const [k, x] of m) by.set(k, (by.get(k) ?? 0) + x / l.length); return by; };
      const [u, d] = [mean(usual), mean(slow)], sum = (m) => [...m.values()].reduce((a, b) => a + b, 0);
      console.log(`SPLIT ${title}: a usual picture ${sum(u).toFixed(1)} ms, one of the slowest tenth ${sum(d).toFixed(1)}`);
      for (const [k] of [...new Map([...d, ...u])].sort((a, b) => (d.get(b[0]) ?? 0) + (u.get(b[0]) ?? 0) - (d.get(a[0]) ?? 0) - (u.get(a[0]) ?? 0)).slice(0, 14)) console.log(`SPLIT    ${k.padEnd(34)} ${(u.get(k) ?? 0).toFixed(2).padStart(6)}  ${(d.get(k) ?? 0).toFixed(2).padStart(6)}`);
      all = [];
    },
    off,
  };
}
module.exports = { watchOf };
