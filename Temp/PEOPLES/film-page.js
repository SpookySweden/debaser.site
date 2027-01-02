/* Plays one galaxy's history on its own dots and lanes. DATA is put in front of this by film.cjs. Everything is read off the rows at a year: any moment can be asked for. */
const MAP = 900;
const canvas = document.getElementById('sky');
/* Wide: the words beside the galaxy. Narrow: under it, so that they stay large. */
let W, H, X, TOP, tall;
function shape() {
  tall = document.documentElement.clientWidth < 1000;
  [W, H, X, TOP] = tall ? [900, 1560, 30, 880] : [1600, 900, MAP + 46, 0];
  canvas.width = W;
  canvas.height = H;
}
shape();
const g = canvas.getContext('2d');
const BACK = '#07070d', WORD = '#f2f0e6', DIM = '#a5a8ba';
const ease = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
const on = (r, y) => r[0] <= y && y < (r[1] ?? Infinity);

/* ---- time: each beat has its years and its seconds; between two beats the years run fast ---- */
const beats = DATA.beats, TOTAL = DATA.seconds;
const knots = [];
{
  const held = beats.reduce((a, b) => a + b.seconds, 0);
  const gaps = beats.map((b, i) => Math.max(0, b.from - (i === 0 ? 0 : beats[i - 1].to)));
  const all = gaps.reduce((a, b) => a + Math.sqrt(b), 0) || 1;
  let t = 0;
  knots.push([0, 0]);
  beats.forEach((b, i) => {
    t += ((TOTAL - held) * Math.sqrt(gaps[i])) / all;
    knots.push([t, b.from]);
    b.at = t;
    t += b.seconds;
    knots.push([t, b.to]);
  });
}
const yearAt = (t) => {
  for (let i = 1; i < knots.length; i += 1) if (t <= knots[i][0]) { const [[t0, y0], [t1, y1]] = [knots[i - 1], knots[i]]; return t1 === t0 ? y1 : y0 + ((y1 - y0) * (t - t0)) / (t1 - t0); }
  return knots.at(-1)[1];
};
const beatAt = (t) => { let k = -1; beats.forEach((b, i) => { if (t >= b.at - 0.15) k = i; }); return k; };

/* ---- where one looks: the whole galaxy, or near the suns a beat is about ---- */
const ALL = { x: 0, z: 0, s: (MAP / 2 - 24) / DATA.radius };
const lookOf = (b) => {
  if (!b || !b.near || b.near.length === 0) return ALL;
  const at = b.near.map((k) => DATA.suns[k]);
  const [x0, x1, z0, z1] = [Math.min(...at.map((p) => p[0])), Math.max(...at.map((p) => p[0])), Math.min(...at.map((p) => p[1])), Math.max(...at.map((p) => p[1]))];
  const s = Math.min(ALL.s * 3.2, (MAP - 300) / Math.max(x1 - x0, z1 - z0, 1));
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, s: Math.max(ALL.s, s) };
};
const cameraAt = (t) => {
  let now = ALL;
  for (const b of beats) { const u = ease((t - b.at + 0.5) / 1.6); if (u <= 0) break; const to = lookOf(b); now = { x: now.x + (to.x - now.x) * u, z: now.z + (to.z - now.z) * u, s: now.s + (to.s - now.s) * u }; }
  return now;
};

const INKS = ['#8d9a6a', '#7f8fb5', '#a9826e', '#6fa39a', '#9a7fa3', '#a39a6a', '#6f8f74', '#8a7a8f', '#7a98a8', '#a08878'];
const inkOf = (p) => DATA.inks[p] ?? INKS[p % INKS.length];
const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };

function wrap(text, x, y, width, size, lead, ink, bold) {
  g.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
  g.fillStyle = ink;
  let line = '';
  for (const word of text.split(' ')) {
    if (line !== '' && g.measureText(`${line} ${word}`).width > width) { g.fillText(line, x, y); y += lead; line = word; } else line = line === '' ? word : `${line} ${word}`;
  }
  if (line !== '') { g.fillText(line, x, y); y += lead; }
  return y;
}
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

function draw(t) {
  const y = Math.min(DATA.years - 1, yearAt(t));
  const c = cameraAt(t);
  const px = (p) => [MAP / 2 + (p[0] - c.x) * c.s, MAP / 2 + (p[1] - c.z) * c.s];
  const near = Math.sqrt(c.s / ALL.s);
  g.fillStyle = BACK;
  g.fillRect(0, 0, W, H);
  g.save();
  g.beginPath();
  g.rect(0, 0, MAP, MAP);
  g.clip();
  // The galaxy's own dust of suns.
  for (let i = 0; i < DATA.grains.length; i += 3) {
    const x = MAP / 2 + (DATA.grains[i] - c.x) * c.s, z = MAP / 2 + (DATA.grains[i + 1] - c.z) * c.s;
    if (x < -2 || x > MAP || z < -2 || z > MAP) continue;
    g.fillStyle = DATA.grains[i + 2] > 120 ? 'rgba(150,170,220,0.34)' : 'rgba(210,170,140,0.28)';
    g.fillRect(x, z, 1.5, 1.5);
  }
  // Lanes, in the ink of who holds them.
  const held = new Map();
  for (const r of DATA.ways) if (on(r, y)) held.set(r[2] * 4096 + r[3], r[4]);
  for (const [a, b, kind] of DATA.lanes) {
    const [[x0, y0], [x1, y1]] = [px(DATA.suns[a]), px(DATA.suns[b])];
    const p = held.get(a * 4096 + b);
    const star = p !== undefined && DATA.inks[p] !== undefined;
    g.fillStyle = p === undefined ? 'rgba(140,150,180,0.30)' : inkOf(p);
    g.globalAlpha = p === undefined ? 1 : star ? 0.95 : 0.55;
    const long = Math.hypot(x1 - x0, y1 - y0), step = p === undefined ? 9 : kind === 0 ? 4.5 : 6, r = (p === undefined ? 0.8 : star ? 1.9 : 1.2) * near;
    for (let d = step; d < long; d += step) dot(x0 + ((x1 - x0) * d) / long, y0 + ((y1 - y0) * d) / long, r);
    g.globalAlpha = 1;
  }
  // Suns: who lives by them, how many; the dark ones that were lit once.
  const light = new Map();
  for (const r of DATA.lights) if (on(r, y)) light.set(r[2], r);
  const swarm = new Set(), ring = new Set();
  for (const r of DATA.works) if (r[0] <= y) (r[2] === 'swarm' ? swarm : ring).add(r[3]);
  DATA.suns.forEach((s, k) => {
    const [x, z] = px(s);
    const l = light.get(k);
    if (l === undefined) { g.fillStyle = 'rgba(200,200,215,0.55)'; dot(x, z, 1.7 * near); return; }
    const star = DATA.inks[l[3]] !== undefined;
    if (l[4] === 0) { g.strokeStyle = inkOf(l[3]); g.globalAlpha = 0.6; g.lineWidth = 1.5; g.beginPath(); g.arc(x, z, 4.2 * near, 0, 6.2832); g.stroke(); g.globalAlpha = 1; return; }
    g.fillStyle = inkOf(l[3]);
    g.globalAlpha = star ? 1 : 0.75;
    dot(x, z, [0, 3, 4.4, 6][l[4]] * near * (star ? 1.15 : 0.9));
    g.globalAlpha = 1;
    if (ring.has(k) || swarm.has(k)) for (let i = 0; i < 14; i += 1) { g.fillStyle = swarm.has(k) ? 'rgba(255,255,255,0.55)' : inkOf(l[3]); dot(x + Math.cos((i / 14) * 6.2832) * 10 * near, z + Math.sin((i / 14) * 6.2832) * 10 * near, 1.1 * near); }
  });
  // A young people on a world in another's ground: a ring of its own ink round the old one's sun.
  for (const r of DATA.within) if (on(r, y)) { const [x, z] = px(DATA.suns[r[2]]); g.strokeStyle = inkOf(r[3]); g.lineWidth = 3; g.beginPath(); g.arc(x, z, 12 * near, 0, 6.2832); g.stroke(); }
  // Somebody wakes: a ring runs out from their sun. Names stand at the homes of those the story is about.
  const k = beatAt(t);
  if (k >= 0 && beats[k].ring !== undefined) { const u = (t - beats[k].at) / 2.2; if (u >= 0 && u < 1) { const [x, z] = px(DATA.suns[beats[k].ring]); g.strokeStyle = beats[k].ink; g.globalAlpha = 1 - u; g.lineWidth = 4; g.beginPath(); g.arc(x, z, 14 + 150 * ease(u), 0, 6.2832); g.stroke(); g.globalAlpha = 1; } }
  g.font = `700 30px ${FONT}`;
  const put = [];
  for (const n of DATA.names) if (on(n, y)) {
    const spot = px(DATA.suns[n[2]]);
    const x = spot[0];
    let z = spot[1];
    const wide = g.measureText(n[3]).width;
    // (Not where a front burns: then on the other side of its sun.)
    const burns = (from) => DATA.fronts.some((r) => on(r, y) && [0.35, 0.5, 0.65].some((v) => { const [a, b] = [px(DATA.suns[r[2]]), px(DATA.suns[r[3]])]; return Math.abs(a[1] + (b[1] - a[1]) * v - z) < 30 && a[0] + (b[0] - a[0]) * v > from - 12 && a[0] + (b[0] - a[0]) * v < from + wide + 12; }));
    const [right, other] = [x + 18, x - 18 - wide];
    const left = right + wide > MAP - 8 || (burns(right) && !burns(other) && other > 8) ? other : right;
    // (Two names never lie on each other: the later one goes under.)
    for (const q of put) if (Math.abs(q[1] - z) < 42 && left < q[0] + q[2] + 12 && q[0] < left + wide + 12) z = q[1] + 42;
    put.push([left, z, wide, n[3]]);
    g.fillStyle = 'rgba(7,7,13,0.72)';
    g.fillRect(left - 6, z - 20, wide + 12, 40);
    g.fillStyle = inkOf(n[4]);
    g.fillText(n[3], left, z + 11);
  }
  window.NAMES = put;
  // Fronts: two inks press on one lane, and a white spark between them.
  for (const r of DATA.fronts) if (on(r, y)) {
    const [a, b] = [px(DATA.suns[r[2]]), px(DATA.suns[r[3]])];
    const u = 0.5 + 0.28 * Math.sin(t * 5 + r[2]);
    const [oa, ob] = [light.get(r[2])?.[3], light.get(r[3])?.[3]];
    g.lineWidth = 5 * near;
    for (const [from, to, v, o] of [[a, b, u, oa], [b, a, 1 - u, ob]]) { g.strokeStyle = o === undefined ? '#fff' : inkOf(o); g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(from[0] + (to[0] - from[0]) * v, from[1] + (to[1] - from[1]) * v); g.stroke(); }
    g.fillStyle = '#fff';
    dot(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (5 + 2 * Math.sin(t * 17 + r[3])) * near);
  }
  g.restore();
  // The words.
  const WIDE = W - X - 40;
  g.fillStyle = DIM;
  g.font = `400 30px ${FONT}`;
  g.fillText('Year', X, TOP + 92);
  g.fillStyle = WORD;
  g.font = `700 76px ${FONT}`;
  g.fillText((Math.round(y / 1000) * 1000).toLocaleString('en-GB'), X, TOP + 166);
  const pace = (yearAt(Math.min(TOTAL, t + 0.05)) - yearAt(Math.max(0, t - 0.05))) / (Math.min(TOTAL, t + 0.05) - Math.max(0, t - 0.05));
  g.fillStyle = DIM;
  g.font = `400 28px ${FONT}`;
  g.fillText(pace > 2_500 ? 'the years rush by' : `one second here: ${Math.max(10, Math.round(pace / 10) * 10).toLocaleString('en-GB')} years`, X, TOP + 212);
  if (k >= 0) {
    g.globalAlpha = Math.min(1, Math.max(0, (t - beats[k].at + 0.15) / 0.4));
    const end = wrap(beats[k].big, X, TOP + (tall ? 292 : 350), WIDE, 52, 62, beats[k].ink, true);
    wrap(beats[k].small, X, end + 14, WIDE, 36, 48, WORD, false);
    g.globalAlpha = 1;
  }
  // Who the story is about, and how many suns are theirs now.
  const many = new Map();
  for (const l of light.values()) if (l[4] > 0) many.set(l[3], (many.get(l[3]) ?? 0) + 1);
  let row = H - 46 - (DATA.cast.length - 1) * 46;
  for (const p of DATA.cast) {
    const n = many.get(p.id) ?? 0, lives = on([p.from, p.to], y);
    g.globalAlpha = lives ? 1 : 0.35;
    g.fillStyle = inkOf(p.id);
    dot(X + 11, row - 10, 11);
    g.font = `700 32px ${FONT}`;
    g.fillText(p.name, X + 38, row);
    g.fillStyle = WORD;
    g.font = `400 32px ${FONT}`;
    g.fillText(y < p.from ? 'not yet' : lives ? (n === 0 ? 'one world' : `${n} sun${n === 1 ? '' : 's'}`) : 'gone', X + 230, row);
    g.globalAlpha = 1;
    row += 46;
  }
}

/* ---- playing ---- */
const bar = document.getElementById('bar'), key = document.getElementById('key');
let at = 0, going = !matchMedia('(prefers-reduced-motion: reduce)').matches, last = null;
bar.max = String(TOTAL);
const label = () => { key.textContent = going ? 'Pause' : at >= TOTAL ? 'Again' : 'Play'; };
key.onclick = () => { if (at >= TOTAL) at = 0; going = !going; last = null; label(); };
bar.oninput = () => { at = Number(bar.value); going = false; label(); draw(at); };
function beat(ms) {
  if (going) { if (last !== null) at = Math.min(TOTAL, at + (ms - last) / 1000); last = ms; if (at >= TOTAL) { going = false; label(); } bar.value = String(at); draw(at); }
  if (!window.STILL) requestAnimationFrame(beat);
}
label();
draw(0);
addEventListener('resize', () => { shape(); draw(at); });
window.FILM = { draw, TOTAL, yearAt, canvas };
requestAnimationFrame(beat);
