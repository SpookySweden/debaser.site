// The prefetch picker's check, shown red: each plant breaks one promise in a copy of prefetch.ts (the real file is never
// touched) and Temp/check-cyclical-prefetch.cjs, pointed at the copy with PREFETCH_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-prefetch.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 12 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'prefetch.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-prefetch.cjs');
const source = fs.readFileSync(REAL, 'utf8').split('\r\n').join('\n'); // a checkout may have CRLF; the anchors are LF
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prefetch-plant-'));
const PLANT = path.join(dir, 'prefetch.ts');

const PLANTS = [
  { name: 'switchMargin ignored (any lead counts)', from: 'bestScore - heldScore >= p.switchMargin', to: 'bestScore - heldScore >= 0' },
  { name: 'holdMs ignored (switches the moment a rival leads)', from: 'if (nowMs - p.rivalSince >= p.holdMs) {', to: 'if (true) {' },
  { name: 'a rival that loses the lead keeps its hold running', from: '  } else {\n    p.rivalOn = false;\n  }\n  return p.held;', to: '  }\n  return p.held;' },
  { name: 'a different rival inherits the first one\'s hold', from: '!p.rivalOn || p.rival !== best || nowMs < p.rivalSince', to: '!p.rivalOn || nowMs < p.rivalSince' },
  { name: 'time going backwards counts as held time', from: ' || nowMs < p.rivalSince', to: '' },
  { name: 'heading ignored', from: 'score += AHEAD * cos *', to: 'score += 0 * cos *' },
  { name: 'heading reversed (favours dots behind)', from: 'score += AHEAD * cos *', to: 'score -= AHEAD * cos *' },
  { name: 'no fade: direction outranks a dot under the pointer', from: '(d >= fade ? 1 : d / fade)', to: '1' },
  { name: 'no zoom gate (far out still picks)', from: 'if (zoom < p.zoomShare * zoomMost) {', to: 'if (false) {' },
  { name: 'zoom gate boundary: exactly at the share is null', from: 'zoom < p.zoomShare * zoomMost', to: 'zoom <= p.zoomShare * zoomMost' },
  { name: 'reach ignored (any dot on screen is a candidate)', from: '!(d <= reach) || s !== s', to: '!(d <= 1e30) || s !== s' },
  { name: 'reach edge is out', from: '!(d <= reach) || s !== s', to: '!(d < reach) || s !== s' },
  { name: 'zooming out keeps the held dot', from: '    p.heldOn = false;\n    p.rivalOn = false;\n    return null;\n  }\n\n  // The heading', to: '    p.rivalOn = false;\n    return null;\n  }\n\n  // The heading' },
  { name: 'ties go to the last dot', from: 'if (score > bestScore) {', to: 'if (score >= bestScore) {' },
  { name: 'distance ignores y (objects)', from: 'dy = o.y - py;', to: 'dy = 0;' },
  { name: 'a held dot out of reach is still held', from: '!heldOn || !heldFound || best === held', to: '!heldOn || best === held' },
  { name: 'a non-finite seed is a candidate', from: ' || s !== s', to: '' },
  { name: 'reads Math.random', from: '  let hx = 0;', to: '  let hx = Math.random() * 0;' },
  { name: 'allocates an object per call', from: '  const reach = p.reach;', to: '  (p as unknown as { tmp: unknown }).tmp = { t: nowMs };\n  const reach = p.reach;' },
  { name: 'the state holds a function (not clone-safe)', from: '    rivalSince: 0,\n  };', to: '    rivalSince: 0,\n    fn: () => 0,\n  } as Prefetch;' },
  { name: 'a NaN clock is not refused', from: ' || !Number.isFinite(nowMs)', to: '' },
  { name: 'reorders the caller\'s dots', from: '  const listed = Array.isArray(dots);', to: '  if (Array.isArray(dots)) (dots as unknown[]).reverse();\n  const listed = Array.isArray(dots);' },
  { name: 'columns ignore n', from: 'n = cols.n !== undefined ? cols.n : Math.min(', to: 'n = Math.min(' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, PREFETCH_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (source.split(p.from).length !== 2) {
      console.log(`MISSING ${p.name}: text not in prefetch.ts exactly once`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, () => p.to));
    const run = runCheck(PLANT);
    const why = /(?:AssertionError|Error)[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-prefetch: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-prefetch: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
