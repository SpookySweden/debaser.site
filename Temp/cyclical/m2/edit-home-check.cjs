// check-cyclical-dive: home's dot holds HOME at every DETAIL, in several cycles (STARFIELD's find, 13th).
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-cyclical-dive.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const a = "  ok(same > 5000, `a LOW or MEDIUM dot holds its HIGH patch's galaxy (${same} dots, every one)`);\n";
if (s.split(a).length !== 2) throw new Error('anchor');
s = s.replace(a, a + `  // Home's dot (\`homeDotOf\`: the map's HOME mark, the HOME reading, a dive home) holds HOME at every DETAIL in every cycle: at HIGH
  // the middle two columns tie and the plain nearest went one patch west, an ordinary galaxy laid unlit (STARFIELD, 2026-12-13).
  for (const detail of ['high', 'medium', 'low']) {
    for (const cyc of [n, n + 1, n + 7]) {
      const cycle = R.makeCycle(u, cyc, { detail });
      const home = S.homeDotOf(cycle);
      assert.equal(G.galaxySeed(u, cyc, cycle.matter, home), G.HOME_SEED, \`home's dot holds HOME at \${detail.toUpperCase()}, cycle \${cyc} (dot \${home})\`);
    }
  }
  ok(true, "home's dot holds HOME at HIGH, MEDIUM and LOW, in three cycles");
`);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
