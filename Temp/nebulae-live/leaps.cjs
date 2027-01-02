/*
 * HOW HARD ONE PICTURE GIVES WAY TO THE NEXT in a flight to a star that stands in three clouds (the film of `check-omega-nebula-near.cjs` `among`), by how quickly it may at the worst (`live.ts` `standNow`: the share of `STAGES.turned` that is left, and so many times quicker with a third one waiting).
 *   node Temp/nebulae-live/leaps.cjs 0.12/3 0.3/3 0.12/1 0.3/1
 */
const { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), ROOT = path.join(__dirname, '..', '..'), live = path.join(ROOT, 'app/lib/backdrops/starfieldplus/nebula/live.ts');
const text = fs.readFileSync(live, 'utf8').replace(/\r\n/g, '\n'), from = text.indexOf('    const third = best !== null'), row = text.slice(from, text.indexOf('\n    if (stands.much >= 1)', from));
if (from < 0) throw new Error('standNow has moved');
Promise.all(process.argv.slice(2).map((comes) => new Promise((done) => {
  const [least, third] = comes.split('/').map(Number), to = row.replace('? 3 : 1;', `? ${third} : 1;`).replace(/\([\d.]+ \+ [\d.]+ \* holds \* holds\)/, `(${least} + ${1 - least} * holds * holds)`), out = path.join(ROOT, 'Temp/shots/near', `leaps-${comes.replace('/', '-')}`);
  if (to === row && comes !== '0.12/3') throw new Error('nothing changed');
  const child = spawn(process.execPath, ['Temp/nebula-body/film.cjs', out, 'name=among', 'on=1', 'pick=new', 'stars=in', 'stand=0.5', 'every=14', 'cell=4', 'lag=laptop', 'steady=1', 'which=0', 'minute=24', 'cycle=60', 'met=near,inside', 'watch=1', 'jumps=1', `swap=${encodeURIComponent(JSON.stringify(['starfieldplus/nebula/live.ts', row, to]))}`], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
  let said = '';
  child.stdout.on('data', (d) => { said += d; });
  child.on('close', (code) => {
    const light = (said.split('\n').find((l) => l.startsWith('LIGHT')) ?? '').split(' ').slice(1).map(Number), leaps = light.map((q, n) => [n, q, q / light[n - 1]]).filter(([n, q]) => n > 30 && n < 330 && (n - 1) % 7 >= 2 && q > 12).sort((a, b) => b[2] - a[2]);
    console.log(`${comes}: ${code === 0 ? '' : 'FAILED '}${leaps.filter((q) => q[2] > 2.5).length} leaps over 2.5 times; the hardest ${leaps.slice(0, 5).map((q) => `${q[0]}: ${q[1]} (${q[2].toFixed(1)} times)`).join(', ')}; over 60: ${light.slice(31, 330).filter((q) => q > 60).length} pictures`);
    done();
  });
})));
