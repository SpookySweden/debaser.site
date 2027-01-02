/** Galaxies' facts, read off the sky once and kept beside (Temp is not committed but this file): node Temp/PEOPLES/keep.cjs out.json spiral:1000 giant:50000 ... */
const { load } = require('./load.cjs');
const ST = load('app/lib/backdrops/cyclical/structure'), W = load('app/lib/life/galaxy/worlds');
const [out, ...list] = process.argv.slice(2);
require('node:fs').writeFileSync(out, JSON.stringify(list.map((one) => { const [kind, seed] = one.split(':'); return { kind, galaxy: W.galaxyFacts(Number(seed), ST.buildGalaxy(Number(seed), { kind, heart: null })) }; })));
