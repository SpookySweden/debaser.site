/* TRUE SIZES, how its checks run: the clean run, then a copy of the code per planted fault, each red on its own claim; TS_LANES at a time (4). */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
/** `plants`: name -> [file under app/lib/backdrops, the line, the fault, the claim it breaks (its number)]. `run(tree, claim)`: `claim(no, words, ok, what)`. */
module.exports = function check(file, plants, run) {
  if (process.env.TS_TREE) {
    let bad = 0;
    const only = process.env.TS_CLAIM;
    Promise.resolve(run(process.env.TS_TREE, (no, words, ok, what = '') => { if (!ok) bad += 1; console.log(`${ok ? '  ok  ' : '  FAIL'} ${no}. ${words}${what === '' ? '' : ` (${what})`}`); }, only)).then(() => process.exit(bad > 0 ? 1 : 0), (e) => { console.log('  BROKE', e.stack); process.exit(2); });
    return;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'true-sizes-'));
  const go = (tree, claim) => new Promise((done) => { const c = spawn(process.execPath, [file], { env: { ...process.env, TS_TREE: tree, TS_PLANTED: tree === ROOT ? '' : '1', ...(claim ? { TS_CLAIM: claim } : {}) } }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('close', (code) => done({ code, o })); });
  // (The clean run a claim at a time, side by side with the faults: sooner done.)
  const claims = [...new Set(Object.values(plants).map((p) => p[3]))];
  const jobs = [...claims.map((n) => [`clean ${n}`, null, n]), ...Object.entries(plants)], got = {};
  const lane = async () => { while (jobs.length > 0) {
    const [name, plant, alone] = jobs.shift();
    let tree = ROOT;
    if (plant !== null) {
      tree = path.join(tmp, name);
      fs.cpSync(path.join(ROOT, 'app/lib'), path.join(tree, 'app/lib'), { recursive: true });
      const at = path.join(tree, 'app/lib/backdrops', plant[0]), text = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
      if (text.split(plant[1]).length !== 2) { got[name] = { code: 9, o: `the line to plant in is there ${text.split(plant[1]).length - 1} times` }; continue; }
      fs.writeFileSync(at, text.replace(plant[1], () => plant[2]));
    }
    got[name] = await go(tree, String(plant === null ? alone : plant[3]));
  } };
  const from = Date.now();
  Promise.all(Array.from({ length: Number(process.env.TS_LANES ?? 4) }, lane)).then(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    let missed = 0;
    for (const n of claims) { process.stdout.write(got[`clean ${n}`].o); if (got[`clean ${n}`].code !== 0 || !got[`clean ${n}`].o.includes(`  ok   ${n}.`)) missed += 1; }
    for (const [name, plant] of Object.entries(plants)) { const red = got[name].code === 1 && got[name].o.includes(`  FAIL ${plant[3]}.`); if (!red) missed += 1; console.log(`  ${red ? 'red ' : 'MISS'} plant ${name} (claim ${plant[3]})${red ? '' : `: ${got[name].o.slice(-600)}`}`); }
    console.log(`${path.basename(file)}: ${missed === 0 ? 'green, every plant red' : 'NOT GREEN'} (${Math.round((Date.now() - from) / 1000)} s)`);
    process.exit(missed === 0 ? 0 : 1);
  });
};
