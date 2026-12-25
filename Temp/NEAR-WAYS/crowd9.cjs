/**
 * CLAIM 9 OF THE NEAR WAYS' CHECK, IN A CROWD (only on GitHub): `main`'s own check as it is, or with the kit's told clock (`fixed`), so many at once with so many idle spinners beside them.
 *   node Temp/NEAR-WAYS/crowd9.cjs <was | fixed> <green | plant> <runs> <at once> <spinners>
 */
const fs = require('node:fs'), os = require('node:os'), { spawn } = require('node:child_process');
if (process.env.FLEET !== '1') { console.log('only on GitHub'); process.exit(1); }
const [how, what, runs, atOnce, spin] = process.argv.slice(2), file = `Temp/check-omega-near-ways-${how}.cjs`;
let t = fs.readFileSync('Temp/check-omega-near-ways.cjs', 'utf8');
const was = "stand('middle', { ...small, w: 600, h: 323 }), V = T.K.at('starfieldplus/nebula/live'), Ke = T.K.at('starfieldplus/nebula/kept'); inGulf(T, 60);";
if (how === 'fixed' && t.split(was).length !== 2) throw new Error('claim 9 has moved');
if (how === 'fixed') t = t.replace(was, () => was.replace('h: 323 }', 'h: 323, fixed: true }'));
// (Half of the planted fault alone: `body`, a dark cloud's own light; `floor`, the faint light of any.)
const halves = { body: [", 'floor: v === round ? 0 : FAINTEST * (1 - blackThere(near))', 'floor: 0'", ''], floor: ["'* outs * stays(blackThere(near))', '', ", ''] };
if (halves[how] !== undefined) { if (t.split(halves[how][0]).length !== 2) throw new Error('its plant has moved'); t = t.replace(halves[how][0], () => ''); }
fs.writeFileSync(file, t);
const mine = how === 'probe' ? [require('node:path').join(__dirname, 'probe9.cjs'), what] : null;
const burners = Array.from({ length: +spin }, () => spawn(process.execPath, ['-e', 'for(;;){Math.sqrt(Math.random())}'], { stdio: 'ignore' }));
const once = () => new Promise((done) => { const from = Date.now(), p = spawn(process.execPath, mine ?? [file, '--claim', '9', ...(what === 'plant' ? ['--plant'] : [])]); let said = ''; p.stdout.on('data', (d) => { said += d; if (mine !== null) process.stdout.write(d); }); p.stderr.on('data', (d) => (said += d)); p.on('close', (code) => done({ code, said: said.trim().split('\n').pop().slice(0, 160), s: Math.round((Date.now() - from) / 1000) })); });
(async () => {
  const all = []; let left = +runs;
  await Promise.all(Array.from({ length: +atOnce }, async () => { while (left > 0) { left -= 1; const r = await once(); all.push(r); console.log(`RUN ${how} ${what} ${r.code === 0 ? 'green' : 'RED'} ${r.s} s: ${r.said}`); } }));
  for (const b of burners) b.kill('SIGKILL');
  console.log(`SUM ${how} ${what}, ${atOnce} at once and ${spin} spinners on ${os.cpus().length} cores: ${all.filter((r) => r.code === 0).length} green, ${all.filter((r) => r.code !== 0).length} red of ${all.length}; ${new Set(all.map((r) => r.said)).size} different answers`);
})();
