/**
 * GALAXIES MEET 2 (`MEET.own` in app/lib/backdrops/cyclical/pair-map.ts; docs/lanes/galaxies-meet-map-2/REPORT.md): a torn galaxy is the galaxy the map draws alone, its own suns moved.
 *   1 as its grains take over from the map's own picture nothing changes: as many cells, the same places, the same light and inks, for spiral, giant and dwarf, smudge, half shaped and near
 *   2 the suns the tide takes are the galaxy's own: the n-th is the n-th of its swarm, at its place
 *   3 as the two are one nothing jumps: the last picture of the meeting beside the first of the galaxy that is left; and one come upon late is the same galaxy, cell for cell
 *   4 the galaxy that is left has the light its two would have: no less than the host's alone, no more than both
 *   5 from picture to picture (a sixtieth of a second at CYCLE 60) no more than a few of its cells change: no sun is dealt afresh
 *   6 nobody's way there changes it: two skies, one that watched all along and one that came just now, the same picture
 *   7 made in short slices, and what is left of a pair is small: its suns at rest
 * Run: node Temp/check-omega-pair-same.cjs [--plants]   (each planted fault must be caught; three at a time)
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const K = require('../scripts/omega-pair-kit.cjs');
const [MAP, SIM, DRAW, MAKE] = ['pair-map', 'sim', 'pair-draw', 'pair-make'].map((f) => `cyclical/${f}.ts`);
const PLANTS = {
  second: [MAP, '  own: true,\n', '  own: false,\n', '1'],
  dimmer: [SIM, 'const swarms = (!always || own)', 'const swarms = !always', '1'],
  plain: [MAP, 'inkOf(state, dot, heat, 0, dwarfs)', 'inkOf(state, dot, heat, 3)', '1'],
  pulled: [DRAW, '* (mineOwn === undefined ? 1 : begun);', ';', '1'],
  whole: [MAP, '(same ? shapedOf(c.zoom[g] * lensOf(state)) : 1)', '1', '1'],
  others: [MAKE, '    swarm.place(k, at);', '    swarm.place(k + 7, at);', '2'],
  hop: [MAKE, '    grainInto(pair, 1, d, i, p, 0);\n    for (let q', '    grainInto(pair, 0.9, d, i, p, 0);\n    for (let q', '3'],
  recolour: [DRAW, 'const homely = rest !== undefined && !tail && lot < back;', 'const homely = false;', '3'],
  dim: [DRAW, 'home[d].want, LIES', '0.3 * home[d].want, LIES', '4'],
  afresh: [DRAW, 'const lot = seeds.luck[i] / 255;', 'const lot = seeds.luck[i] / 255; if (((i + Math.floor(f * 28800)) & 3) === 0) continue;', '5'],
  lump: [MAKE, 'grains: 40 },', 'grains: 4000 },', '7'],
  mine: [MAP, 'meet.m.start, allMeetings(cycle)), seed);', 'state.rails.f, [{ ...meet.m, i: patchIndexOf(cycle.matter.qx[dot], cycle.matter.qy[dot]), start: state.rails.f - 0.03 * (1 + (++SEEN % 2)), len: 0, lighter: 1 }]), seed);', '6'],
};
const argv = process.argv.slice(2);
if (!argv.includes('--one')) {
  const run = (env, claim) => new Promise((go) => {
    const p = spawn(process.execPath, [__filename, '--one', claim], { env: { ...process.env, ...env } });
    let [out, err] = ['', ''];
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => go({ code, out, err }));
  });
  const jobs = argv.includes('--plants')
    ? Object.entries(PLANTS).map(([name, plant]) => async () => {
      const r = await run({ SAME_PLANT: name }, plant[3]);
      const said = (/AssertionError[^:]*: (.*)/.exec(r.err) || [])[1] || r.err.slice(0, 300);
      const ok = r.code !== 0 && said.startsWith(`${plant[3]} `);
      console.log(`${ok ? 'red, as it must be' : 'NOT CAUGHT RIGHTLY'}: ${name}: ${said}`);
      return ok;
    })
    : ['1', '2,3', '4,5,6,7'].map((c) => async () => { const r = await run({}, c); process.stdout.write(r.out + (r.code === 0 ? '' : r.err)); return r.code === 0; });
  let bad = 0;
  Promise.all([0, 1, 2].map(async () => { while (jobs.length > 0) if (!(await jobs.shift()())) bad += 1; })).then(() => {
    if (bad === 0) console.log('check-omega-pair-same: passed');
    process.exit(bad === 0 ? 0 : 1);
  });
} else {
  const plant = PLANTS[process.env.SAME_PLANT];
  const edit = (file, text) => {
    if (plant === undefined || file !== plant[0]) return text;
    assert.equal(text.split(plant[1]).length, 2, 'the plant finds its place');
    return text.replace(plant[1], () => plant[2]) + (process.env.SAME_PLANT === 'mine' ? '\nlet SEEN = 0;\n' : '');
  };
  const T = require('./galaxies-meet-map-2/kit.cjs').open(K.ROOT, [360, 200], edit);
  const which = argv[argv.indexOf('--one') + 1].split(',');
  const light = T.L('cyclical/one-light.ts').lightOf;
  const { heightOf } = T.L('cyclical/lift.ts');
  const { spreadAt } = T.L('cyclical/cosmology.ts');
  const PAIRS = { 'two spirals': [414, 5], 'a giant and a spiral': [416, 10], 'a spiral and a dwarf': [415, 14], 'two dwarfs': [415, 1], 'a giant and a spiral far off': [415, 2] };
  const KINDS = ['dwarf', 'spiral', 'giant'];
  const made = (s, meet) => { for (let q = 0; q < 40; q += 1) { s.web(); if (meet.pair !== null || meet.left !== null) break; } return s.web(); };
  const drop = (meet) => Object.assign(meet, { pair: null, work: null, left: null, come: 0 });
  /** The cells round a galaxy (1.5 of its half), and what they hold. */
  const round = (s, dot, z, px) => {
    const { cam } = s.c.root;
    const at = T.M.pairPlace(s.c, dot, { w: T.w, h: T.h, x: cam.x, y: cam.y, height: heightOf(cam.z, cam.lift ?? 0), seen: cam.z, k: spreadAt(s.c.rails.f) });
    const trait = T.S.traitsOf(s.c.cycle)[dot];
    const half = T.S.smudgeRadius(z, trait) * ((trait & 3) === 1 ? T.S.longOf(z) : 1) * 1.5;
    const lit = new Map();
    let sum = 0;
    for (let y = 0; y < T.h; y += 1) for (let x = 0; x < T.w; x += 1) { const p = px[y * T.w + x]; if (p !== 0 && Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) <= half) { lit.set(y * T.w + x, p); sum += light(p); } }
    return { lit, sum };
  };
  /** The share of cells of either that the other has, and has in all but the same ink. */
  const alike = (a, b) => {
    let [place, ink] = [0, 0];
    for (const [q, p] of a) { const o = b.get(q); if (o === undefined) continue; place += 1; if ([0, 8, 16].every((k) => Math.abs(((o >>> k) & 255) - ((p >>> k) & 255)) <= 3)) ink += 1; }
    const all = Math.max(1, a.size, b.size);
    return [place / all, ink / all];
  };
  const tests = {
    1() {
      const said = [];
      for (const [name, [hour, k]] of Object.entries(PAIRS)) for (const z of [14, 24, 38]) for (const who of name.endsWith('far off') ? [0] : [0, 1]) { // (Its visitor stands behind another galaxy's halo.)
        const s = T.sky(hour);
        const meet = s.list()[k];
        const dot = who === 0 ? meet.host : meet.visitor;
        s.at(s.when(meet, 0.002));
        s.look(dot, z);
        s.alone(true);
        drop(meet);
        const was = round(s, dot, z, s.web());
        s.alone(false);
        const now = round(s, dot, z, made(s, meet));
        // (Its host too far off to be in view: no grains are asked for.)
        if (meet.pair === null) continue;
        const [place, ink] = alike(was.lit, now.lit);
        const kind = KINDS[T.S.traitsOf(s.c.cycle)[dot] & 3];
        const tell = `${kind} of ${name} at zoom ${z}: ${was.lit.size} cells, then ${now.lit.size}; ${(place * 100).toFixed(0)}% in the same place, ${(ink * 100).toFixed(0)}% in the same ink; light ${was.sum.toFixed(1)}, then ${now.sum.toFixed(1)}`;
        // (A galaxy of a few cells may have one of them otherwise; and one standing before another changes places with it.)
        assert.ok(place >= Math.min(0.93, 1 - 1.5 / was.lit.size), `1 the first picture in grains is the galaxy the map drew: ${tell}`);
        assert.ok(ink >= Math.min(0.88, 1 - 2.5 / was.lit.size), `1 its inks as well: ${tell}`);
        assert.ok(Math.abs(now.sum - was.sum) <= 0.04 * was.sum + 1, `1 its light as well: ${tell}`);
        if (z === 24 || kind === 'giant') said.push(tell);
      }
      assert.ok(['dwarf', 'spiral', 'giant'].every((kind) => said.some((t) => t.startsWith(kind))), '1 every kind is seen');
      console.log(`1 the hand-over changes nothing:\n    ${said.join('\n    ')}`);
    },
    2() {
      const G = T.L('cyclical/giants.ts');
      const { galaxySeed } = T.L('cyclical/galaxies.ts');
      const { patchIndexOf } = T.L('cyclical/places.ts');
      let seen = 0;
      for (const [hour, k] of [PAIRS['a giant and a spiral'], PAIRS['two dwarfs']]) {
        const s = T.sky(hour);
        const meet = s.list()[k];
        s.at(s.when(meet, 0.1));
        s.look(meet.host, 24);
        made(s, meet);
        const { c } = s;
        for (const d of [0, 1]) {
          const dot = d === 0 ? meet.host : meet.visitor;
          const kind = T.S.traitsOf(c.cycle)[dot] & 3;
          if (kind === 1) continue;
          const seed = galaxySeed(c.u, c.n, c.cycle.matter, dot);
          const swarm = kind === 0 ? G.dwarfSwarm(seed) : G.giantSwarm(G.giantOf(c.cycle, patchIndexOf(c.cycle.matter.qx[dot], c.cycle.matter.qy[dot]), meet.m.start, T.S.allMeetings(c.cycle)), seed);
          const { seeds } = meet.pair.sides[d];
          const at = new Float64Array(4);
          for (let n = 0, i = 0; i < 300; n += 1) {
            swarm.place(n, at);
            if (at[2] < 0) continue;
            assert.ok(Math.hypot(seeds.u[i] - at[0], seeds.v[i] - at[1]) < 1e-6 && Math.abs(seeds.old[i] - at[3]) < 1e-6, `2 sun ${i} of a ${KINDS[kind]} in the pair is sun ${i} of that galaxy on the map`);
            i += 1;
            seen += 1;
          }
        }
      }
      console.log(`2 ${seen} suns looked at, each the galaxy's own at its own place`);
    },
    3() {
      const said = [];
      for (const [name, [hour, k]] of Object.entries(PAIRS)) for (const z of [24, 38]) {
        const s = T.sky(hour);
        const meet = s.list()[k];
        s.at(s.when(meet, 0.99995));
        s.look(meet.host, z);
        const was = round(s, meet.host, z, made(s, meet));
        s.at(s.when(meet, 1.00005));
        const now = round(s, meet.host, z, s.web());
        const [place, ink] = alike(was.lit, now.lit);
        const tell = `${name} at zoom ${z}: ${was.lit.size} cells, then ${now.lit.size}; ${(place * 100).toFixed(0)}% in the same place, ${(ink * 100).toFixed(0)}% in the same ink`;
        assert.ok(place >= Math.min(0.9, 1 - 4.5 / was.lit.size) && ink >= Math.min(0.85, 1 - 5.5 / was.lit.size), `3 as they are one nothing jumps: ${tell}`);
        // The end of the last tails, and one who comes later.
        s.at(s.when(meet, 1.35));
        s.look(meet.host, z);
        const watched = made(s, meet);
        const other = T.sky(hour);
        const theirs = other.list()[k];
        other.at(other.when(theirs, 1.35));
        other.look(theirs.host, z);
        assert.ok(made(other, theirs).every((p, q) => p === watched[q]), `3 one come upon late is the same galaxy: ${name}`);
        said.push(tell);
      }
      console.log(`3 as they are one:\n    ${said.join('\n    ')}`);
    },
    4() {
      for (const [name, [hour, k]] of Object.entries(PAIRS)) {
        const s = T.sky(hour);
        const meet = s.list()[k];
        s.at(s.when(meet, 1.35));
        s.look(meet.host, 38);
        s.alone(true);
        drop(meet);
        const host = round(s, meet.host, 38, s.web());
        s.alone(false);
        const left = round(s, meet.host, 38, made(s, meet));
        const wide = meet.plan.bodies[1].cells / meet.plan.bodies[0].cells;
        const tell = `${name}: the host alone ${host.sum.toFixed(1)}, what is left ${left.sum.toFixed(1)}`;
        assert.ok(left.sum >= 0.6 * host.sum && left.sum <= (1.35 + 1.5 * wide * wide) * host.sum, `4 what is left has the light of its two: ${tell}`);
        console.log(`4 ${tell}`);
      }
    },
    5() {
      for (const [name, [hour, k]] of Object.entries(PAIRS)) {
        const s = T.sky(hour);
        const meet = s.list()[k];
        const m = meet.plan.swing.moments;
        let worst = 0;
        for (const f of [0.05, 0.6 * m.pass1, m.apo, 0.9, 0.97]) {
          s.at(s.when(meet, f));
          s.look(meet.host, 38);
          let was = round(s, meet.host, 38, made(s, meet)).lit;
          const step = 1 / 60 / 3600 / meet.m.len;
          for (let q = 1; q <= 8; q += 1) {
            s.at(s.when(meet, f + q * step));
            const now = round(s, meet.host, 38, s.web()).lit;
            worst = Math.max(worst, 1 - alike(was, now)[0]);
            was = now;
          }
        }
        assert.ok(worst < 0.12, `5 no sun is dealt afresh: ${name}: ${(worst * 100).toFixed(0)}% of its cells changed in one picture`);
        console.log(`5 ${name}: at most ${(worst * 100).toFixed(1)}% of its cells change in a picture`);
      }
    },
    6() {
      const [hour, k] = PAIRS['a giant and a spiral'];
      const s = T.sky(hour);
      const meet = s.list()[k];
      s.at(s.when(meet, 0.01));
      s.look(meet.host, 24);
      made(s, meet);
      for (const f of [0.2, 0.4]) { s.at(s.when(meet, f)); s.web(); }
      s.look(meet.host, 24);
      const watched = s.web();
      const other = T.sky(hour);
      const theirs = other.list()[k];
      other.at(other.when(theirs, 0.4));
      other.look(theirs.host, 24);
      assert.ok(made(other, theirs).every((p, q) => p === watched[q]), '6 one who came just now sees what one sees who watched');
      console.log('6 the same for one who watched and one who came just now');
    },
    7() {
      const MK = T.L(MAKE);
      const G = T.L('cyclical/giants.ts');
      const s = T.sky(415);
      const meet = s.list()[1];
      const suns = meet.plan.bodies.map((b) => G.dwarfSwarm(b.seed));
      // (A slice's own cost is the least of several makes. The swarm keeps its first suns: dealt anew each time here.)
      let least = [];
      let pair;
      for (let q = 0; q < 5; q += 1) {
        const work = MK.makePair(meet.ask, meet.plan, suns.map((w, d) => { const heaps = T.L('cyclical/grains.ts').heapsOf(meet.plan.bodies[d].seed); return { fills: w.fills, place: (n, into) => G.dwarfSunAt(heaps, meet.plan.bodies[d].seed, n, into) }; }));
        const took = [];
        for (;;) { const t = performance.now(); const r = work.next(); took.push(performance.now() - t); if (r.done) { pair = r.value; break; } }
        least = took.map((t, i) => Math.min(t, least[i] ?? Infinity));
      }
      const worst = Math.max(...least);
      assert.ok(worst < 1.5, `7 no slice of making is long (${worst.toFixed(2)} ms)`);
      T.L(DRAW).freePair(pair);
      assert.ok(pair.bytes < 80_000 && pair.sides === undefined, `7 what is left is small (${pair.bytes} bytes)`);
      console.log(`7 made in ${least.length} slices, the longest ${worst.toFixed(2)} ms, ${least.reduce((a, b) => a + b, 0).toFixed(0)} ms in all; left: ${pair.bytes} bytes`);
    },
  };
  for (const n of which) tests[n]();
}
