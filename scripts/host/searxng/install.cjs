/*
 * Puts SearXNG on SERVER for SEARCH's SITES (SPEC-search-everything.md, push 5; Luke 2026-12-23 "Yes, after a 1-hour trial",
 * the trial's numbers in I:\DEBASER\sessions\handovers\l2-search-searxng-cost.md). SERVER ONLY, run by hand:
 *   node scripts/host/searxng/install.cjs            (again after a change of settings or version: it replaces the container)
 *   node scripts/host/searxng/install.cjs --remove   (takes the container and the task away; the image stays)
 *
 * One container: 512 MB and 1 core at most, 127.0.0.1:8888 only, NO container log (it would hold search words), starting by
 * itself after a reboot. Its settings, secret and the MATCH-ON watcher live in I:\DEBASER\searxng; the task
 * "DebaserSearxng" starts the watcher once a minute with no window, and it checks for the flag every 5 seconds until the
 * next one takes over. The site asks it only when told SEARXNG_URL
 * (G:\DEBASER-HOST\site.env: SEARXNG_URL=http://127.0.0.1:8888).
 */
const { execFileSync } = require('node:child_process');
const { copyFileSync, existsSync, mkdirSync, writeFileSync } = require('node:fs');
const { randomBytes } = require('node:crypto');
const { join } = require('node:path');

const IMAGE = 'searxng/searxng:2026.12.23-83df62b08';
const NAME = 'debaser-searxng';
const PORT = 8888;
const HOME = 'I:\\DEBASER\\searxng';
const TASK = 'DebaserSearxng';

const run = (command, args) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const quietly = (command, args) => {
  try {
    return run(command, args);
  } catch {
    return null;
  }
};

quietly('docker', ['rm', '-f', NAME]);
if (process.argv.includes('--remove')) {
  quietly('schtasks', ['/Delete', '/TN', TASK, '/F']);
  console.log('SearXNG removed: no container, no task. The image and I:\\DEBASER\\searxng stay.');
  process.exit(0);
}

mkdirSync(join(HOME, 'config'), { recursive: true });
copyFileSync(join(__dirname, 'settings.yml'), join(HOME, 'config', 'settings.yml'));
copyFileSync(join(__dirname, 'watch.cjs'), join(HOME, 'watch.cjs'));
const secret = join(HOME, 'secret.env');
if (!existsSync(secret)) writeFileSync(secret, `SEARXNG_SECRET=${randomBytes(32).toString('hex')}\n`);
const hidden = join(HOME, 'watch-hidden.vbs');
writeFileSync(hidden, `' Run by the task "${TASK}": SearXNG's MATCH-ON watcher, with no window.\r\nCreateObject("WScript.Shell").Run """${process.execPath}"" ""${join(HOME, 'watch.cjs')}""", 0, False\r\n`);

run('docker', ['run', '-d', '--name', NAME, '--restart', 'unless-stopped', '--log-driver', 'none', '--memory', '512m', '--memory-swap', '512m', '--cpus', '1', '-p', `127.0.0.1:${PORT}:8080`, '-e', 'GRANIAN_WORKERS=1', '--env-file', secret, '-v', `${join(HOME, 'config')}:/etc/searxng`, IMAGE]);
run('schtasks', ['/Create', '/TN', TASK, '/TR', `wscript.exe //B "${hidden}"`, '/SC', 'MINUTE', '/MO', '1', '/F']);
console.log(`container: ${run('docker', ['inspect', '--format', 'restart={{.HostConfig.RestartPolicy.Name}} log={{.HostConfig.LogConfig.Type}} memory={{.HostConfig.Memory}} cpus={{.HostConfig.NanoCpus}}', NAME])}`);
console.log(`published: ${run('docker', ['port', NAME])}; task: ${TASK}, every minute`);
