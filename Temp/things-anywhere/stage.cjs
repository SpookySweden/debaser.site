// The bench's stage (Temp/round-ground/stage.cjs) with real helper threads that make what stands there. `made`: hands the near things over to them; `settle`: pictures until all that is wanted lies there.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), { stage } = require('../round-ground/stage.cjs'), { ROUND } = require('./code.cjs');
const WORKER = ts.transpileModule(fs.readFileSync(path.join(ROUND, 'land-helper.worker.ts'), 'utf8').replace(/^import .*$/m, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, removeComments: true } }).outputText.replace(/^export .*$/m, '');
const PAGE = (worker) => `
window.held = null;
const startLand = () => new Worker(URL.createObjectURL(new Blob(['importScripts("' + location.origin + '/code.js");\\n{ const { LandHand } = ROUND;\\n' + ${JSON.stringify(worker)} + '}'], { type: 'text/javascript' })));
const eight = { get: (l, f, i, j) => (l > 8 ? null : source.get(l, f, i, j)), ask: (n) => source.ask(n) };
async function made(at, height, water) { let wet; if (water) { const j = await (await fetch('/things.json')).json(); wet = { ...j.water, body: await (await fetch('/things.water')).arrayBuffer() }; } window.held?.helpers.end(); window.held = new ROUND.Held(new ROUND.LandHelpers(eight, startLand), at, height, wet); round.near = window.held.near; }
/** Pictures' worth of asking and laying, nothing drawn, until it rests. */
async function settle(eye, most = 100) { const t = performance.now(); let n = 0; held.near.prepare(gl, eye, round.look); for (; performance.now() - t < most * 1000; n += 1) { held.prepare(gl, eye); await bring(); await new Promise((ok) => setTimeout(ok, 4)); if (n > 20 && held.rests) break; held.whole(); } held.whole(); return { ms: Math.round(performance.now() - t), pictures: n, rests: held.rests, failed: held.helpers.failed, lying: held.names().length, ...held.told, error: gl.getError() }; }
`;
/** (Switched off in the drawer, `things-switch.ts`; the bench switches it on for itself.) */
const ON = [['round/things-switch.ts', 'ANYWHERE: boolean = false', 'ANYWHERE: boolean = true']];
async function open(o = {}) { const S = await stage({ ...o, plants: [...ON, ...(o.plants ?? [])] }); await S.page.evaluate((t) => { const s = document.createElement('script'); s.textContent = t; document.body.append(s); }, PAGE(o.worker ? o.worker(WORKER) : WORKER)); return { ...S, made: (at, height, water = false) => S.page.evaluate(([a, h, w]) => made(a, h, w), [at, height, water]), settle: (eye, most) => S.page.evaluate(([e, m]) => settle(e, m), [eye, most]) }; }
module.exports = { open };
