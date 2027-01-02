// STILLS OF THREE KINDS OF GAS WORLD, off and on: one with a ring, the hottest, the coldest large one; each from the whole ball down, a still every eighth roll. node Temp/gas-way/three.cjs <out folder>
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFile } = require('node:child_process'), P = require('./page.cjs'), [out] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true }); P.WAY.GAS_WAY.on = true;
  const { systems } = P.world.follow(P.open(600, 323), 7, 3), all = [];
  for (let k = 0; k < systems.length; k += 1) for (let p = 0; p < systems[k].planets.length; p += 1) { const one = P.LIVE.gasKnown(systems, k, p); if (one !== null) all.push({ k, p, ring: !!systems[k].planets[p].ring, warm: one.look.warm, kind: one.look.kind }); }
  const byWarm = [...all].sort((a, b) => a.warm - b.warm), picked = { ring: all.find((o) => o.ring && !(o.k === 7 && o.p === 3)), hot: byWarm.at(-1), cold: byWarm[0] };
  console.log(`${all.length} gas worlds`); for (const [name, o] of Object.entries(picked)) console.log(name, JSON.stringify(o));
  const one = (name, o, off) => new Promise((done) => execFile(process.execPath, [path.join(__dirname, 'page.cjs'), path.join(out, `${name}-${off ? 'old' : 'new'}`), String(o.k), String(o.p), '8', ...(off ? ['--off'] : [])], { maxBuffer: 1e8 }, (e, so, se) => { console.log(`${name} ${off ? 'old' : 'new'} ${e ? `RED ${e.code} ${se.slice(0, 300)}` : 'ok'}\n${so.trim()}`); done(!e); }));
  const jobs = Object.entries(picked).filter(([, o]) => o !== undefined).flatMap(([name, o]) => [[name, o, false], [name, o, true]]), said = []; const lane = async () => { while (jobs.length) said.push(await one(...jobs.shift())); }; await Promise.all([lane(), lane(), lane()]);
  process.exit(said.every(Boolean) ? 0 : 1);
})();
