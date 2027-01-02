/**
 * THE SPARKLE's kit: the real engine in Node, no browser, compiled from a tree (`load(root, name)`), so today and the new one are drawn by the
 * same script. `plant`: [file, from, to, from, to...], lines broken on purpose. Needs `typescript` (NODE_PATH may say where).
 */
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const found = (p) => [`${p}.ts`, path.join(p, 'index.ts'), p].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());

/** One file compiled, kept by what is in it: only what changed is compiled again. */
const STORE = path.join(os.tmpdir(), 'debaser-kit-ts');
function compiled(text) {
  const kept = path.join(STORE, `${createHash('sha1').update(`${ts.version}\n${text}`).digest('hex')}.js`);
  if (fs.existsSync(kept)) return fs.readFileSync(kept, 'utf8');
  const js = ts.transpileModule(text, { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
  fs.mkdirSync(STORE, { recursive: true });
  const part = `${kept}.${process.pid}`;
  fs.writeFileSync(part, js);
  // (Another run may have put the same one there a moment ago, and be reading it: then theirs will do.)
  try { fs.renameSync(part, kept); } catch { fs.rmSync(part, { force: true }); }
  return js;
}

function load(root = ROOT, name = 'now', plant = null, lay = [], only = null) {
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
    const js = compiled(text);
    const to = path.join(OUT, path.relative(base, file)).replace(/\.ts$/, '.js');
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, js);
    for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(found(path.resolve(path.dirname(file), m[1])));
  };
  // (`only`: these files and what they need, no galaxy: for a drawing looked at by itself.)
  if (only !== null) for (const f of only) go(path.join(base, `${f}.ts`));
  else for (const f of ['sim', 'dive', 'cycle', 'rails', 'fate', 'places', 'looks', 'galaxies', 'structure', 'field', 'layout']) go(path.join(base, 'cyclical', `${f}.ts`));
  if (only === null) for (const f of ['book', 'book-held', 'sparkle', 'suns-hookup']) if (fs.existsSync(path.join(base, 'cyclical', `${f}.ts`))) go(path.join(base, 'cyclical', `${f}.ts`));
  if (only === null) go(path.join(base, 'starfieldplus', 'def.ts'));
  for (const f of ['giant', 'shellnear', 'sun-end', ...(only === null ? ['sun-face-open'] : [])]) if (fs.existsSync(path.join(base, 'starfieldplus', `${f}.ts`))) go(path.join(base, 'starfieldplus', `${f}.ts`));
  if (!planted) throw new Error(`nothing loads ${plant[0]}`);
  const at = (f) => require(path.join(OUT, `${f}.js`));
  // (Its switch is off till Luke has said yes: here it is on, but in a tree loaded as `off`, `today` or `before`.)
  // (ONE switch for all of it since 2026-12-23, SUNS_LIVE; a tree of before that has the sparkle's own.)
  if (fs.existsSync(path.join(OUT, 'starfieldplus', 'sun-now.js'))) at('starfieldplus/sun-now').SUNS_LIVE.on = !['off', 'today', 'before'].includes(name);
  if (fs.existsSync(path.join(OUT, 'cyclical', 'sparkle.js')) && 'on' in at('cyclical/sparkle').SPARKLE) at('cyclical/sparkle').SPARKLE.on = !['off', 'today', 'before'].includes(name);
  const S = only === null ? at('cyclical/sim') : null;
  const E = at('engine');
  if (S !== null) S.AUTO.on = false;
  if (S !== null) at('cyclical/darkmatter').OPENING.late = Infinity;
  const css = fs.readFileSync(path.join(root, 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = {};
  for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  if (only !== null) return { at, E, palette, ground: palette.nigrosine };
  return { at, S, E, palette, ground: palette.nigrosine, D: at('cyclical/dive'), C: at('cyclical/cycle'), R: at('cyclical/rails'), P: at('cyclical/places') };
}
module.exports = { load, ROOT };
