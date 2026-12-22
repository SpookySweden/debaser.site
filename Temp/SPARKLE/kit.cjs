/**
 * THE SPARKLE's kit: the real engine in Node, no browser, compiled from a tree (`load(root, name)`), so today and the new one are drawn by the
 * same script. `plant`: [file, from, to, from, to...], lines broken on purpose. Needs `typescript` (NODE_PATH may say where).
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const found = (p) => [`${p}.ts`, path.join(p, 'index.ts'), p].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());

function load(root = ROOT, name = 'now', plant = null, lay = []) {
  let planted = plant === null;
  const OUT = fs.mkdtempSync(path.join(os.tmpdir(), `sparkle-${name}-`));
  process.on('exit', () => fs.rmSync(OUT, { recursive: true, force: true }));
  const base = path.join(root, 'app', 'lib', 'backdrops');
  const done = new Set();
  const go = (file) => {
    if (done.has(file)) return;
    done.add(file);
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (plant !== null && file.replace(/\\/g, '/').endsWith(plant[0])) {
      for (let k = 1; k < plant.length; k += 2) {
        if (!text.includes(plant[k])) throw new Error(`plant text not found in ${plant[0]}: ${plant[k]}`);
        text = text.replace(plant[k], () => plant[k + 1]);
      }
      planted = true;
    }
    // (`lay`: a list of such edits, each to its own file, laid over a copy: a hook-up tried before it is made.)
    for (const [where, ...edits] of lay) if (file.replace(/\\/g, '/').endsWith(`backdrops/${where}`)) for (let k = 0; k < edits.length; k += 2) {
      if (text.split(edits[k]).length !== 2) throw new Error(`${where}: this line is there ${text.split(edits[k]).length - 1} times, not once: ${edits[k].slice(0, 120)}`);
      text = text.replace(edits[k], () => edits[k + 1]);
    }
    const js = ts.transpileModule(text, { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
    const to = path.join(OUT, path.relative(base, file)).replace(/\.ts$/, '.js');
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, js);
    for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(found(path.resolve(path.dirname(file), m[1])));
  };
  for (const f of ['sim', 'dive', 'cycle', 'rails', 'fate', 'places', 'looks', 'galaxies', 'structure', 'field', 'layout']) go(path.join(base, 'cyclical', `${f}.ts`));
  for (const f of ['book', 'book-held', 'sparkle', 'suns-hookup']) if (fs.existsSync(path.join(base, 'cyclical', `${f}.ts`))) go(path.join(base, 'cyclical', `${f}.ts`));
  go(path.join(base, 'starfieldplus', 'def.ts'));
  if (!planted) throw new Error(`nothing loads ${plant[0]}`);
  const at = (f) => require(path.join(OUT, `${f}.js`));
  // (Its switch is off till Luke has said yes: here it is on, but in a tree loaded as `off`, `today` or `before`.)
  if (fs.existsSync(path.join(OUT, 'cyclical', 'sparkle.js'))) at('cyclical/sparkle').SPARKLE.on = !['off', 'today', 'before'].includes(name);
  const S = at('cyclical/sim');
  const E = at('engine');
  S.AUTO.on = false;
  at('cyclical/darkmatter').OPENING.late = Infinity;
  const css = fs.readFileSync(path.join(root, 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = {};
  for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  return { at, S, E, palette, ground: palette.nigrosine, D: at('cyclical/dive'), C: at('cyclical/cycle'), R: at('cyclical/rails'), P: at('cyclical/places') };
}
module.exports = { load, ROOT };
