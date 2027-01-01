// The measuring page's own script (measure.cjs puts it after the code): down into a gas world and out again, today's picture and the way IN TURNS, picture by picture, with a fixed piece of work (the ruler) between.
const $ = (id) => document.getElementById(id), lines = [], put = (t) => { lines.push(t); $('out').value = lines.join('\n'); }, say = (t) => { $('say').textContent = t; }, next = () => new Promise(requestAnimationFrame);
const asked = new URLSearchParams(location.search), quick = asked.has('quick'), only = asked.get('size');
const L = window.__new, G = L('starfieldplus/gas/way.ts').GAS_WAY, S = L('starfieldplus/sim.ts'), K = L('knobs.ts'), E = L('engine.ts'), SEE = L('seeing/looking.ts'), HELP = L('starfieldplus/gas/helper.ts'), V = L('starfieldplus/gas/live.ts');
// (The near clouds' two helper threads, from the page's own code: the text of the script before this one. real.cjs has the same for the other tools.)
const RINGS = L('starfieldplus/gas/rings.ts'), THREAD = URL.createObjectURL(new Blob([`${$('code').textContent.replaceAll('window.', 'self.')};{const take=self.__new('starfieldplus/gas/ring-hand.ts').ringHand((m)=>self.postMessage(m,m.room===null?[]:[m.room]));self.onmessage=(e)=>take(e.data);}`], { type: 'text/javascript' }));
RINGS.ringThread.start = () => new Worker(THREAD);
const at = (a, f) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * f))].toFixed(1).padStart(5) : '    -'; }, three = (a) => `${at(a, 0.5)} /${at(a, 0.95)} /${at(a, 1)}`;
const sum = () => { const t = performance.now(); let z = 0; for (let i = 0; i < 2e6; i += 1) z = (z * 31 + i) | 0; window.KEEP = z; return performance.now() - t; };
const WHERE = [['the ball', (z) => z > 0.2], ["over a belt's edge", (z) => z > 0.03], ['down to the towers', (z) => z > 0.009], ['between them', () => true]];
(async () => {
  L('starfieldplus/hearth.ts').HEARTH.on = false;
  put(`INTO A GAS WORLD, measuring page, ${new Date().toISOString().slice(0, 16)}Z`); put(navigator.userAgent); put(`${navigator.hardwareConcurrency} threads, screen x${devicePixelRatio}. ms a picture: middle / one in twenty / worst; to hold: 14 / 18`);
  const gl = document.createElement('canvas').getContext('webgl'), dbg = gl?.getExtension('WEBGL_debug_renderer_info'); put(`card: ${gl ? gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'none'} (this world is drawn by the processor, not by the card)`);
  const palette = Object.fromEntries(E.DYES.filter((n) => DYES[n]).map((n) => [n, E.pixelFromHex(DYES[n])])), en = S.starfieldplusEngine, short = [];
  let made = null;
  for (const [w, h] of only ? [only.split('x').map(Number)] : quick ? [[384, 216]] : [[600, 323], [480, 258], [384, 216]]) {
    const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(10, 8, 8) }, values = K.parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { music: 0, moments: 0, detail: 'high', twinkle: 0, colours: 'true' }), px = new Uint32Array(w * h), c = $('c'), ctx = c.getContext('2d');
    c.width = w; c.height = h; const image = new ImageData(new Uint8ClampedArray(px.buffer), w, h);
    const sides = [false, true].map((on) => { G.on = on; const state = L('cyclical/dive.ts').galaxyOf(L('cyclical/galaxies.ts').HOME_SEED, env), s = { on, state, by: WHERE.map(() => []), all: [], rest: [] }; s.pic = () => { G.on = on; const t = performance.now(); en.step(state, values, env); SEE.seeThrough(values); px.fill(0); en.render(state, values, px, palette, env); SEE.seeThrough(null); return performance.now() - t; }; s.act = (what) => { G.on = on; en.action(state, what, values, env); }; return s; });
    say(`${w} x ${h}: flying there...`);
    for (const s of sides) { s.pic(); S.goTo(s.state, 17, values, 3); for (let n = 0; n < 900 && s.state.visit.arrive < 1; n += 1) { s.pic(); if (n % 12 === 0) await next(); } }
    const one = V.gasKnown(sides[1].state.systems, 17, 3);
    if (made === null) { say('Growing its air (some seconds)...'); const hand = L('starfieldplus/gas/hand.ts').gasHand((m) => (made = m)); hand.take(one); for (let t = performance.now(); hand.goOn();) if (performance.now() - t > 40) { await next(); t = performance.now(); } L('starfieldplus/gas/streets.ts').putStreets(made.streets); HELP.keep(one.key, L('starfieldplus/gas/skin.ts').makeSkin(made.air, made.curls, made.whole)); }
    say(`${w} x ${h}: down between the towers and out again. Please leave this window in front.`);
    for (const s of sides) for (let n = 0; n < 130; n += 1) { s.pic(); if (n % 4 === 0) await next(); }
    for (const s of sides) s.state.visit.zoom = 0.8;
    const ruler = []; let turn = 0;
    // (Down and out twice: a roll every ten pictures; the first ride only warms the browser up. The way goes deeper than today's: today's waits at its own stop, and is timed there.)
    for (let ride = 0; ride < (quick ? 1 : 2); ride += 1) for (const way of ['zoom-in', 'rest', 'zoom-out', 'rest']) for (let r = 0; r < (way === 'rest' ? 4 : 27); r += 1) {
      if (way !== 'rest') for (const s of sides) { const z = s.state.visit.zoom; if (way === 'zoom-in' ? z > 0.0062 : z < 0.8) s.act(way); }
      for (let i = 0; i < 10; i += 1) {
        for (const s of turn % 2 ? [...sides].reverse() : sides) { const ms = s.pic(); if (s.on) ctx.putImageData(image, 0, 0); if (ride === 0 && !quick) continue; if (way === 'rest') s.rest.push(ms); else { s.all.push(ms); s.by[WHERE.findIndex(([, is]) => is(sides[1].state.visit.shown))].push(ms); } }
        turn += 1; if (i === 5) ruler.push(sum()); await next();
      }
    }
    put(''); put(`${w} x ${h}, ${sides[1].all.length} pictures each             today                  the way`);
    for (const [n, [name]] of WHERE.entries()) put(`   ${name.padEnd(24)}${three(sides[0].by[n])}    ${three(sides[1].by[n])}`);
    put(`   ${'the whole ride'.padEnd(24)}${three(sides[0].all)}    ${three(sides[1].all)}`); put(`   ${'at rest'.padEnd(24)}${three(sides[0].rest)}    ${three(sides[1].rest)}`); put(`   the ruler (2.5 where this page was made): ${three(ruler)}`);
    short.push(`${w}: today ${at(sides[0].all, 0.5).trim()} / ${at(sides[0].all, 0.95).trim()}, the way ${at(sides[1].all, 0.5).trim()} / ${at(sides[1].all, 0.95).trim()}`);
  }
  put(''); put(`IN ONE LINE: ${short.join('; ')}`); say('Done. Please copy the text below.'); window.DONE = lines.join('\n');
})().catch((e) => { put(`IT STOPPED: ${e && e.stack}`); say('It stopped. Please copy the text below.'); window.DONE = lines.join('\n'); });
