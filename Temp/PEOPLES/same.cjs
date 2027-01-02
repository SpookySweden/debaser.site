/**
 * THE SAME HISTORY IN EVERY BROWSER: node Temp/PEOPLES/same.cjs   (on GitHub's Windows: Chrome, Edge and Firefox are there)
 * The site's own files are handed to each browser as they stand; it makes the galaxies and their histories itself and sends back a print of each. All must be node's, letter for letter.
 */
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const mods = {};
const fileOf = (base) => [base, `${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
function take(base) {
  const file = fileOf(base);
  const id = path.relative(ROOT, file).replace(/\\/g, '/');
  if (mods[id] !== undefined) return id;
  mods[id] = '';
  const text = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.json')) { mods[id] = `module.exports=${text}`; return id; }
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  mods[id] = js.replace(/require\("(\.[^"]+)"\)/g, (_, spec) => `require(${JSON.stringify(take(path.resolve(path.dirname(file), spec)))})`);
  return id;
}
const ids = Object.fromEntries([['ST', 'app/lib/backdrops/cyclical/structure'], ['W', 'app/lib/life/galaxy/worlds'], ['H', 'app/lib/life/galaxy/history']].map(([k, f]) => [k, take(path.join(ROOT, f))]));
const body = `
const process={env:{NODE_ENV:'production'}};const kept={};const require=(id)=>{if(kept[id])return kept[id].exports;const module={exports:{}};kept[id]=module;MODS[id](module,module.exports,require);return module.exports};
const MODS={${Object.entries(mods).map(([id, js]) => `${JSON.stringify(id)}:(module,exports,require)=>{${js}\n}`).join(',\n')}};
function printsOf(){const {ST,W,H}=Object.fromEntries(Object.entries(${JSON.stringify(ids)}).map(([k,id])=>[k,require(id)]));
return [['spiral',16838],['spiral',1000],['giant',50000],['dwarf',90000]].map(([kind,seed])=>{const g=W.galaxyFacts(seed,ST.buildGalaxy(seed,{kind,heart:null}));const t=performance.now();const h=H.historyOf(g);const ms=performance.now()-t;
const text=JSON.stringify(h,(_,v)=>v===Infinity?'for ever':v);let a=2166136261;for(let i=0;i<text.length;i++)a=Math.imul(a^text.charCodeAt(i),16777619);return {kind,seed,print:(a>>>0).toString(16)+':'+text.length,wars:h.wars.length,ms:Math.round(ms)}})}
`;
const mine = new Function(`${body}\nreturn printsOf();`)();
console.log('node', process.version, JSON.stringify(mine));
const page = `<!DOCTYPE html><meta charset="utf-8"><title>same</title><script>window.onerror=(m)=>{fetch('/said',{method:'POST',body:JSON.stringify({error:String(m)})})};</script><script>${body.replace(/<\/script/g, '<\\/script')}\nfetch('/said',{method:'POST',body:JSON.stringify({agent:navigator.userAgent,prints:printsOf()})});</script>`;
const PLACES = {
  chrome: ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome'],
  edge: ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', '/usr/bin/microsoft-edge'],
  firefox: ['C:\\Program Files\\Mozilla Firefox\\firefox.exe', '/usr/bin/firefox', '/usr/local/bin/firefox'],
};
(async () => {
  let bad = 0, seen = 0;
  for (const [name, list] of Object.entries(PLACES)) {
    const exe = list.find((f) => fs.existsSync(f));
    if (exe === undefined) { console.log(`${name}: not on this computer`); continue; }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `same-${name}-`));
    let child = null;
    const said = await new Promise((done) => {
      const server = http.createServer((ask, answer) => {
        if (ask.method === 'POST') { let t = ''; ask.on('data', (d) => (t += d)); ask.on('end', () => { answer.end('ok'); server.close(); done(JSON.parse(t)); }); return; }
        answer.setHeader('content-type', 'text/html; charset=utf-8');
        answer.end(ask.url === '/' ? page : '');
      }).listen(0, '127.0.0.1', () => {
        const url = `http://127.0.0.1:${server.address().port}/`;
        child = spawn(exe, name === 'firefox' ? ['--headless', '--no-remote', '--profile', dir, url] : ['--headless=new', '--no-first-run', '--no-sandbox', `--user-data-dir=${dir}`, url], { stdio: 'ignore' });
      });
      setTimeout(() => { server.close(); done({ error: 'it said nothing in 120 s' }); }, 120_000).unref();
    });
    child?.kill();
    seen += 1;
    const same = said.prints !== undefined && said.prints.every((p, i) => p.print === mine[i].print);
    if (!same) bad += 1;
    console.log(`${same ? 'SAME' : 'NOT THE SAME'}: ${name} ${said.agent ?? ''} ${JSON.stringify(said.prints ?? said.error)}`);
  }
  console.log(`${seen} browsers, ${bad} otherwise than node`);
  process.exit(seen > 0 && bad === 0 ? 0 : 1);
})();
