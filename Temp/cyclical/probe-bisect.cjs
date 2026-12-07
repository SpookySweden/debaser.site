const { spawnSync } = require('node:child_process');
for (const b of ['x', 'g', 'm', 'h', 'o', 'gmho']) {
  const r = spawnSync(process.execPath, ['Temp/check-cyclical-aim.cjs'], { encoding: 'utf8', env: { ...process.env, AIM_BISECT: b } });
  console.log((r.stdout.split('\n').find((l) => l.startsWith('BISECT')) ?? 'no bisect line: ' + r.stderr.slice(0, 300)));
}
