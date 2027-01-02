#!/usr/bin/env node
/**
 * THE TRUE MAP's tables, once a day on SERVER (Windows' task "DebaserOmegaTables", set up by register-omega-tables-task.ps1 beside this file; a copy of this runs from the host's folder, beside its settings `omega-tables.json`).
 *
 * It brings its own copy of the site (`home`, a worktree nobody works in) to main and runs `scripts/omega-tables.cjs --fill` there: what is missing for the next 52 hours (four more than two days, so that after one day missed there is still something on the shelf as the next run begins) is made on the gaming PC while nobody plays there, else at GitHub, looked
 * through and put where the site reads it; what is over goes. SERVER makes none. While a match is on, or nobody can make them, it tries again every 40 minutes, six times; then the day is missed, which the day ahead is for.
 *
 * Each day: one line in `logs/omega-tables.log` (all of it: `logs/omega-tables-last.txt`). A day missed, or one on which nothing ran at all, is also written in the files of `tell`, which the coordinators read.
 * Stop it: schtasks /change /tn DebaserOmegaTables /disable      On again: /enable      Away for good: schtasks /delete /tn DebaserOmegaTables /f
 * With no tables left the site shows today's map, by itself, universe by universe.
 *
 * omega-tables.json: { "home": "<the worktree>", "lane": "<the gaming PC's lane>", "tell": ["<file>", ...] }
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process');
const TRIES = 6, BETWEEN = 40 * 60_000, GAP = 30 * 3_600_000;

/** One try: main brought here, and the program run. `{ code, text }`. */
function once({ home, lane }) {
  const git = (...args) => spawnSync('git', ['-C', home, ...args], { encoding: 'utf8', windowsHide: true, timeout: 5 * 60_000 });
  const dirty = git('status', '--porcelain', '--untracked-files=no');
  if (dirty.status !== 0 || dirty.stdout.trim() !== '') return { code: 2, text: `its own copy of the site is not as main left it: ${(dirty.stdout || dirty.stderr).slice(0, 300)}` };
  for (const step of [['fetch', '-q', 'origin', 'main'], ['checkout', '-q', '--detach', 'origin/main']]) { const r = git(...step); if (r.status !== 0) return { code: 1, text: `git ${step[0]}: ${r.stderr.slice(0, 300)}` }; }
  const r = spawnSync(process.execPath, ['scripts/omega-tables.cjs', '--fill', '--hours', '52'], { cwd: home, encoding: 'utf8', windowsHide: true, maxBuffer: 64e6, timeout: 6 * 3_600_000, env: { ...process.env, OMEGA_TABLES_LANE: lane ?? '' } });
  return { code: r.status ?? 1, text: `${r.stdout}${r.stderr}${r.error ? `\n${r.error.message}` : ''}` };
}
/** The day. `host`: the folder with the settings and the logs. Gives back whether all is there. */
async function day(host, { run = once, now = Date.now, wait = (ms) => new Promise((on) => setTimeout(on, ms)) } = {}) {
  const settings = JSON.parse(fs.readFileSync(path.join(host, 'omega-tables.json'), 'utf8')), logs = path.join(host, 'logs'), log = path.join(logs, 'omega-tables.log');
  const at = () => `${new Date(now()).toISOString().slice(0, 16)}Z`;
  fs.mkdirSync(logs, { recursive: true });
  const before = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').pop().slice(0, 17) : '', since = now() - Date.parse(before), told = [];
  if (since > GAP) told.push(`NOTHING RAN for ${Math.round(since / 3_600_000)} hours before this`);
  let last = { code: 1, text: '' }, tries = 0;
  while (tries < TRIES) {
    tries += 1;
    last = run(settings);
    fs.writeFileSync(path.join(logs, 'omega-tables-last.txt'), `${at()} try ${tries}, exit ${last.code}\n${last.text}\n`, { flag: tries === 1 ? 'w' : 'a' });
    if (last.code === 0 || last.code === 2) break;
    if (tries < TRIES) await wait(BETWEEN);
  }
  const says = last.text.split('\n').filter((line) => line.startsWith('omega-tables: ') && /put there|old ones|all there|MISSING|NOT TAKEN/.test(line)).map((line) => line.slice(14).trim()).join('; ') || last.text.trim().split('\n').pop().slice(0, 200);
  if (last.code !== 0) told.push(`MISSED: ${says}`);
  fs.appendFileSync(log, `${at()} ${last.code === 0 ? 'done' : 'MISSED'}, ${tries === 1 ? 'first try' : `${tries} tries`}: ${says}\n`);
  if (told.length > 0) for (const file of settings.tell ?? []) fs.appendFileSync(file, `\n\n### ${at()} omega-tables\nFROM THE TABLES' DAILY JOB (a program) | ${told.join(' | ')} | The site shows today's map for a universe without a table; what was made ahead lasts about a day. All it said: ${path.join(logs, 'omega-tables-last.txt')}\n`);
  return last.code === 0;
}
module.exports = { day, TRIES };
if (require.main === module) day(process.env.OMEGA_TABLES_HOST || __dirname).then((all) => { process.exitCode = all ? 0 : 1; }, (error) => { console.error(error); process.exitCode = 1; });
