// node final.cjs <which>: the pictures for Luke, into the hand-over folder.
const { sky, sheet, load, D, W, H } = require('./kit.cjs');
const { spreadAt } = load('cyclical/cosmology.js');
const L = load('cyclical/darkweb.js');
const OUT = 'I:/DEBASER/sessions/handovers/dark-web-1222/';
const clock = (f) => { const m = f * 60; return `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')} of 60:00`; };
const wide = (f) => ({ x: 0.5, y: 0.25, z: 1 / spreadAt(f) });
function shot(f, cam, look, { web = null, body = 'body' } = {}) {
  D.DARK.look = look;
  L.BODY.look = body;
  const kept = [...L.MOMENTS];
  if (web !== null) L.MOMENTS.splice(0, 9, { id: 'proof', from: 0, full: 1e-6, hold: 1, gone: 1.1 });
  const s = sky({ f, cam });
  for (let i = 0; i < 3; i += 1) s.draw();
  L.MOMENTS.splice(0, 9, ...kept);
  return s.pixels.slice();
}
const jobs = {
  async widest() {
    const fr = [];
    for (const [f, name] of [[0.3, 'young'], [0.45, 'grown']]) { fr.push({ words: `BEFORE  the widest view, ${name}, ${clock(f)}`, pixels: shot(f, wide(f), 'unseen') }); fr.push({ words: 'AFTER  the same moment', pixels: shot(f, wide(f), 'layer') }); }
    await sheet(OUT + '1-widest-before-after.png', fr, 2);
  },
  async opens() {
    const fr = [];
    for (const [f, cam, name] of [[0.5, { x: 0.5, y: 0.25, z: 1 }, 'as the page opens'], [0.42, { x: 0.57, y: 0.13, z: 1.8 }, 'a little nearer']]) { fr.push({ words: `BEFORE  ${name}, ${clock(f)}`, pixels: shot(f, cam, 'unseen') }); fr.push({ words: 'AFTER  the same moment', pixels: shot(f, cam, 'layer') }); }
    await sheet(OUT + '2-nearer-before-after.png', fr, 2);
  },
  async knot() {
    const cam = { x: 0.826, y: 0.166, z: 2.6 };
    await sheet(OUT + '3-light-bent-round-a-knot.png', [
      { words: 'BEFORE  a thick knot, no black hole near', pixels: shot(0.42, cam, 'unseen') },
      { words: 'AFTER  the same place: only what it bends', pixels: shot(0.42, cam, 'layer') },
      { words: 'AFTER, WITH THE HIDDEN LAYER TURNED ON to show what is doing it (proof, not what you would see)', pixels: shot(0.42, cam, 'layer', { web: true }) },
    ], 1);
  },
  async map() { await strip('4-web-shows-as-the-old-light-drains.png', [0.056, 0.064, 0.072, 0.08, 0.09, 0.1, 0.108, 0.12]); },
  async suns() { await strip('5-web-shows-as-the-first-suns-light.png', [0.2, 0.21, 0.225, 0.24, 0.255, 0.268, 0.28, 0.3]); },
  async taken() { await strip('6-web-shows-as-the-holes-take-it.png', [0.64, 0.652, 0.665, 0.69, 0.715, 0.74, 0.765, 0.79]); },
  async styles() {
    const fr = [];
    for (const f of [0.09, 0.24, 0.7]) for (const body of ['body', 'chart']) fr.push({ words: `${body === 'body' ? 'A  a dull solid body' : 'B  a chart of lines'}, ${clock(f)}`, pixels: shot(f, wide(f), 'layer', { body }) });
    await sheet(OUT + '7-two-ways-to-draw-the-web.png', fr, 2);
  },
};
async function strip(file, fs) { await sheet(OUT + file, fs.map((f) => ({ words: clock(f), pixels: shot(f, wide(f), 'layer') })), 2); }
jobs[process.argv[2]]();
