#!/usr/bin/env node
/**
 * LEAGUEBOT BUILDS' daily run on SERVER (SPEC-leaguebot-builds.md, push 3b). Windows' task "DebaserLeaguebotBuilds"
 * (registered by Luke's double-click on scripts/host/register-leaguebot-builds-task.cmd, 05:30 every day) runs a copy of
 * this file kept at G:\DEBASER-HOST\leaguebot-builds-daily.cjs.
 *
 * It finds the copy of the site being served (services.json's "site"), then runs that copy's
 *   node --no-warnings scripts\leaguebot-builds.mjs daily
 * which reads U.GG's and Riot's public files for the patch, gathers a tag batch if one has ended, and rebuilds the index
 * the site reads (I:\DEBASER\leaguebot-builds, the site's own default). It never sends a batch: nothing here spends
 * money (Luke's choice, through the coordinator, 2026-12-06: `--submit` stays off until he says otherwise).
 *
 * What it printed goes to G:\DEBASER-HOST\logs\leaguebot-builds-<date>.log; the last 14 are kept. The key (site.env) is
 * read by the script itself only if a batch is waiting, and never printed.
 *
 * Remove the task: schtasks /delete /tn DebaserLeaguebotBuilds /f
 */

const { spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const HOST = 'G:\\DEBASER-HOST';
const LOGS = join(HOST, 'logs');
const KEEP = 14;
const PREFIX = 'leaguebot-builds-';
/** The longest one run may take: a fetch reads ~170 files with a pause between, well under this. */
const TIMEOUT_MS = 60 * 60 * 1000;

function servedCopy() {
  const list = JSON.parse(readFileSync(join(HOST, 'services.json'), 'utf8'));
  const site = Array.isArray(list) ? list.find((s) => s && s.name === 'site') : null;
  if (!site || typeof site.cwd !== 'string') throw new Error('services.json has no "site" with a cwd');
  return site.cwd;
}

function keepLast(n) {
  const logs = readdirSync(LOGS).filter((f) => f.startsWith(PREFIX) && f.endsWith('.log')).sort();
  for (const old of logs.slice(0, Math.max(0, logs.length - n))) rmSync(join(LOGS, old), { force: true });
}

function main() {
  mkdirSync(LOGS, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  const log = join(LOGS, `${PREFIX}${day}.log`);
  const lines = [`${new Date().toISOString()} leaguebot-builds daily: start`];
  let code = 1;
  try {
    const copy = servedCopy();
    const script = join(copy, 'scripts', 'leaguebot-builds.mjs');
    if (!existsSync(script)) throw new Error(`no ${script} in the served copy`);
    lines.push(`served copy: ${copy}`);
    const run = spawnSync(process.execPath, ['--no-warnings', script, 'daily'], { cwd: copy, encoding: 'utf8', windowsHide: true, timeout: TIMEOUT_MS });
    if (run.stdout) lines.push(run.stdout.trimEnd());
    if (run.stderr) lines.push(run.stderr.trimEnd());
    if (run.error) lines.push(`could not run: ${run.error.message}`);
    code = typeof run.status === 'number' ? run.status : 1;
  } catch (error) {
    lines.push(`stopped: ${error instanceof Error ? error.message : error}`);
  }
  lines.push(`${new Date().toISOString()} leaguebot-builds daily: end, exit ${code}`);
  writeFileSync(log, `${lines.join('\n')}\n`, { flag: 'a' });
  keepLast(KEEP);
  process.exitCode = code;
}

main();
