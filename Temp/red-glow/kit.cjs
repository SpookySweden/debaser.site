/**
 * RED GLOW's kit (2026-12-22): the real engine in Node, no browser, compiled from this copy or from another commit's files
 * (`load(root)`), so before and after are drawn by the same script. `plant`: [file, from, to], a line broken on purpose (the check's), or a list of them. Needs `typescript` and `sharp` (NODE_PATH may say where).
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');

const found = (p) => [`${p}.ts`, path.join(p, "index.ts"), p].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
function load(root = ROOT, name = 'now', plant = null) {
  const plants = plant === null ? [] : Array.isArray(plant[0]) ? plant : [plant];
  const done1 = new Set();
  const OUT = path.join(__dirname, 'out', name);
  const base = path.join(root, 'app', 'lib', 'backdrops');
  const done = new Set();
  const go = (file) => {
    if (done.has(file)) return;
    done.add(file);
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    for (const one of plants) {
      if (!file.replace(/\\/g, '/').endsWith(one[0])) continue;
      if (!text.includes(one[1])) throw new Error(`plant text not found in ${one[0]}`);
      text = text.replace(one[1], () => one[2]);
      done1.add(one);
    }
    const js = ts.transpileModule(text, { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
    const to = path.join(OUT, path.relative(base, file)).replace(/\.ts$/, '.js');
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (!process.env.KEEP) fs.writeFileSync(to, js);
    for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(found(path.resolve(path.dirname(file), m[1])));
  };
  for (const f of ['sim', 'dive', 'cycle', 'rails', 'fate', 'places', 'great', 'looks', 'galaxies']) go(path.join(base, 'cyclical', `${f}.ts`));
  for (const one of plants) if (!done1.has(one)) throw new Error(`nothing loads ${one[0]}`);
  const at = (f) => require(path.join(OUT, 'cyclical', `${f}.js`));
  const S = at('sim');
  const E = require(path.join(OUT, 'engine.js'));
  S.AUTO.on = false;
  if (fs.existsSync(path.join(OUT, 'cyclical', 'darkmatter.js'))) at('darkmatter').OPENING.late = Infinity;
  const css = fs.readFileSync(path.join(root, 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = {};
  for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  return { S, E, palette, ground: palette.nigrosine, D: at('dive'), C: at('cycle'), R: at('rails'), F: at('fate'), P: at('places'), G: at('great'), OUT };
}
module.exports = { load, ROOT };
