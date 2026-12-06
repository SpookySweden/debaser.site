/*
 * RESTYLE FOLLOW-UP: contrast in every constitution on /leaguebot, shaped as a drive so the heavy-step lane can send it to
 * the gaming PC: `node Temp/run-mock-drive.cjs Temp/leaguebot-restyle-followup/drive-contrast.cjs`.
 * run-mock-drive starts the mock dev server and passes `--base <url>`; this runs scripts/contrast.cjs against it.
 */
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');

const at = process.argv.indexOf('--base');
if (at === -1) throw new Error('needs --base <url> (run it through Temp/run-mock-drive.cjs)');
const url = `${process.argv[at + 1]}/leaguebot?id=${encodeURIComponent('MOCK PLAYER#EUW')}&server=EUW`;
const r = spawnSync(process.execPath, [join(__dirname, '..', '..', 'scripts', 'contrast.cjs'), '--url', url, '--constitution', 'all'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
