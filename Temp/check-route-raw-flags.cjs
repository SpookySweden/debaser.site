// Raw permission flags to claude-local / claude-or / claude-api are refused outside a linked worktree off main
// (the same rule as --yolo); plan mode and no flag stay allowed; a linked worktree on its own branch may use them.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const route = path.resolve(__dirname, '..', 'scripts', 'claude-route', 'route.cjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'route-raw-'));
const main = path.join(tmp, 'main');
const wt = path.join(tmp, 'wt');
const sh = (cwd, ...a) => { const r = spawnSync('git', a, { cwd, encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); };
fs.mkdirSync(main);
sh(main, 'init', '-q', '-b', 'main');
sh(main, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'x');
sh(main, 'worktree', 'add', '-q', '-b', 'side', wt);
const env = { ...process.env, CLAUDE_ROUTE_DRY: '1', OPENROUTER_API_KEY: 'x', OLLAMA_PC_URL: 'http://127.0.0.1:1', CLAUDE_ROUTE_CLI: 'claude' };
const run = (cwd, ...a) => spawnSync(process.execPath, [route, ...a], { cwd, env, encoding: 'utf8' }).status;
const cases = [
  [main, ['or', '--dangerously-skip-permissions'], 2, 'main: raw skip-permissions refused'],
  [main, ['local', '--allow-dangerously-skip-permissions'], 2, 'main: raw allow-skip refused'],
  [main, ['or', '--permission-mode', 'bypassPermissions'], 2, 'main: raw permission-mode bypass refused'],
  [main, ['local', '--permission-mode=acceptEdits'], 2, 'main: raw permission-mode= refused'],
  [main, ['or', '--permission-mode', 'plan'], 0, 'main: plan mode allowed'],
  [main, ['or', '-p', 'hi'], 0, 'main: no flag allowed'],
  [main, ['or', '--write'], 0, 'main: --write allowed'],
  [main, ['or', '--yolo'], 2, 'main: --yolo refused (as before)'],
  [wt, ['or', '--dangerously-skip-permissions'], 0, 'linked worktree: raw skip allowed'],
  [wt, ['local', '--permission-mode', 'bypassPermissions'], 0, 'linked worktree: raw permission-mode allowed'],
];
let bad = 0;
for (const [cwd, a, want, why] of cases) {
  const got = run(cwd, ...a);
  console.log(`${got === want ? 'ok  ' : 'FAIL'} ${why} (exit ${got}, wanted ${want})`);
  if (got !== want) bad += 1;
}
try { sh(main, 'worktree', 'remove', '--force', wt); fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* temp */ }
process.exit(bad ? 1 : 0);
