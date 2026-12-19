// Builds probe-film.cjs: the dive meter, printing at its first few FOLLOW breaks which dot the engine follows (state.dot) beside the
// meter's own (run.pickDot), and where the engine draws each.
const fs = require('fs');
const path = require('path');
let s = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'scripts', 'omega-dive-film.cjs'), 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
// Its requires are relative to scripts/: resolve them from there.
s = s.replace(/__dirname/g, JSON.stringify(path.join(__dirname, '..', '..', '..', 'scripts')));
rep(
  'function locate(run) {\n',
  "let probes = 0;\nfunction locate(run) {\n  if (probes < 400 && (probes += 0.0, true) && run.state.cosmos && run.state.rung === 'cosmos' && run.pickDot >= 0) { const a = S.dotAt(run.state.cosmos, run.pickDot, run.env); const d = Math.hypot(a.x - run.env.pointer.x, a.y - run.env.pointer.y); if (d > 1.2) { probes += 1; if (probes % 40 !== 1) return locateReal(run); const e = run.state.dot; const b = e >= 0 ? S.dotAt(run.state.cosmos, e, run.env) : null; console.log(`PROBE pick ${run.pickDot} at ${a.x.toFixed(1)},${a.y.toFixed(1)} | engine dot ${e} at ${b ? b.x.toFixed(1) + ',' + b.y.toFixed(1) : '-'} | pointer ${run.env.pointer.x},${run.env.pointer.y} | zoom ${run.state.cosmos.root.cam.z.toFixed(2)} camTo ${run.state.cosmos.root.camTo.z.toFixed(2)} | aim ${JSON.stringify(run.state.cosmos.root.aim)} | f ${run.state.cosmos.rails.f.toFixed(5)} | t ${run.frame ?? run.i ?? '?'}`); } }\n",
);
s = s.replace('function locate(run) {\n', 'function locate(run) { return locateReal(run); }\nfunction locateReal(run) {\n'); fs.writeFileSync(path.join(__dirname, 'probe-film.cjs'), s);
console.log('written');
