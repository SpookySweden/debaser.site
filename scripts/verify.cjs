#!/usr/bin/env node
/**
 * `npm run verify`: lint, tokens, typecheck, then the build. All four must pass (card R1130-36, 2026-11-30).
 *
 * On SERVER the first three run one after another, as before: it keeps SERVER's memory free for the site.
 * On a worker (the gaming PC, the laptop), whose lane sets DEBASER_VERIFY_JOBS=3, lint, tokens and typecheck run side
 * by side when the machine has the memory for it (over 6 GB free), because they read the code without changing it.
 * The build always runs alone, last, and only when the first three passed.
 * Side by side, each step's output is held and printed whole, in the usual order, so the log reads the same.
 *
 * Luke, 2026-11-30: "cpu utilization is low, look into a way to fix this and implement it on every device".
 */
const { spawn } = require('node:child_process');
const os = require('node:os');

const FIRST = ['lint', 'tokens', 'typecheck'];
const NEED_FREE_GB = 6;

function step(name, hold) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(`npm run ${name}`, { shell: true, stdio: hold ? ['ignore', 'pipe', 'pipe'] : 'inherit', windowsHide: true });
    let out = '';
    if (hold) {
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { out += d; });
    }
    child.on('error', (error) => { out += `\n${error.message}\n`; });
    child.on('close', (code) => resolve({ name, code: code ?? 1, out, seconds: Math.round((Date.now() - started) / 1000) }));
  });
}

(async () => {
  // Started by hand on SERVER: GitHub's computers do it, or nothing runs and it says why (scripts/not-here.cjs, 2026-12-25). `npm run verify -- --here` keeps it here.
  const away = require('./not-here.cjs').sendCommands('verify', ['npm run lint', 'npm run -s tokens', 'npm run typecheck', 'npm run build']);
  if (away !== null) process.exit(away);
  if (process.argv.includes('--here')) process.env.NOT_HERE = 'off';

  const jobs = Number(process.env.DEBASER_VERIFY_JOBS) || 1;
  const freeGB = os.freemem() / 1024 ** 3;
  const together = jobs > 1 && freeGB > NEED_FREE_GB;
  if (jobs > 1 && !together) console.log(`verify: ${freeGB.toFixed(1)} GB free (side by side needs over ${NEED_FREE_GB}), so one at a time`);

  if (together) {
    console.log(`verify: ${FIRST.join(', ')} side by side (${freeGB.toFixed(1)} GB free), then the build`);
    const results = await Promise.all(FIRST.map((name) => step(name, true)));
    for (const r of results) {
      process.stdout.write(`\n> ${r.name} (${r.seconds}s, exit ${r.code})\n${r.out}`);
    }
    const failed = results.filter((r) => r.code !== 0);
    if (failed.length) {
      console.error(`\nverify: FAILED at ${failed.map((r) => r.name).join(', ')}`);
      process.exit(1);
    }
  } else {
    for (const name of FIRST) {
      const r = await step(name, false);
      if (r.code !== 0) process.exit(r.code);
    }
  }

  const build = await step('build', false);
  process.exit(build.code);
})();
