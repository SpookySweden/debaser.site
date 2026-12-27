/* eslint-disable */
// ONE LIGHT, where its time goes: the ball drawn by main and by this with the switch on, each under the profiler: self time a picture by function, then the lines whose time grew most, by their text. node Temp/world-light/where.cjs <kind> [away 1.9] [main's commit]
const { load, fly } = require('../terrain-readable/lib.cjs'); const { Session } = require('node:inspector/promises'); const [kind = 'temperate', away = '1.9', rev = '4405f5715'] = process.argv.slice(2);
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const N = 250;
const go = (L, frames, each) => fly(L, { kind, path: 'drag', pace: 0.3, away: Number(away), frames, W: 600, H: 323, suns: (n, { g, t, right }) => { const f = unit(right.map((v, i) => -0.9 * v - 0.35 * t[i])); return { first: unit(g.map((v, i) => v * 0.3 + f[i] * 0.954)) }; } }, each ?? (() => {}));
(async () => {
  const seen = {}; const text = {};
  for (const who of ['main', 'on']) {
    const L = load(who === 'main' ? { rev } : {}); L.FIN.READ.on = false; if (who === 'on') L.get('one-light.ts').ONE_LIGHT.on = true; go(L, 60);
    const s = new Session(); s.connect(); await s.post('Debugger.enable'); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 200 }); await s.post('Profiler.start'); let n = 0; go(L, N, () => { n += 1; }); const { profile } = await s.post('Profiler.stop'); const src = new Map(); for (const id of new Set(profile.nodes.map((k) => k.callFrame.scriptId))) { try { src.set(id, (await s.post('Debugger.getScriptSource', { scriptId: id })).scriptSource.split('\n')); } catch { /* the engine's own */ } } s.disconnect();
    const by = new Map(); const lines = new Map(); const ms = (profile.endTime - profile.startTime) / 1000 / profile.samples.length;
    for (const k of profile.nodes) { const name = k.callFrame.functionName || '(none)'; by.set(name, (by.get(name) ?? 0) + (k.hitCount * ms) / N); for (const t of k.positionTicks ?? []) { const at = `${name}: ${(src.get(k.callFrame.scriptId)?.[t.line - 1] ?? '?').trim().slice(0, 130)}`; lines.set(at, (lines.get(at) ?? 0) + (t.ticks * ms) / N); } }
    seen[who] = by; text[who] = lines;
  }
  const grew = [...text.on].map(([k, v]) => [k, v - (text.main.get(k) ?? 0)]).sort((a, b) => b[1] - a[1]).slice(0, 26); for (const [k, v] of grew) console.log(`WHERE line +${v.toFixed(3)} ${k}`);
  const names = [...new Set([...seen.main.keys(), ...seen.on.keys()])].map((k) => [k, seen.main.get(k) ?? 0, seen.on.get(k) ?? 0]).sort((a, b) => Math.abs(b[2] - b[1]) - Math.abs(a[2] - a[1]));
  for (const [k, a, b] of names.slice(0, 14)) console.log(`WHERE ${kind} ${away} ${k.padEnd(22)} main ${a.toFixed(3)} on ${b.toFixed(3)} ms  ${(b - a >= 0 ? '+' : '') + (b - a).toFixed(3)}`);
})();
