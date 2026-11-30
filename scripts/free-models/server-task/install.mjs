/*
 * FREE MODELS: puts the idle filler's start-up task on SERVER (Luke, 2026-11-30: "yes if you mean the automatically
 * using the home pc gpu").
 *   node scripts/free-models/server-task/install.mjs            the copy of main, the task "DebaserFreeModels", start it
 *   node scripts/free-models/server-task/install.mjs --remove   stop it and delete the task (the copy and its log stay)
 * One scheduled task under the signed-in user, at sign-in, no window, no admin rights.
 * Never remove the copy with `git worktree remove` while its node_modules junction is there: unlink the junction first
 * (--remove does), or the main checkout's packages can go with it.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const MAIN = 'G:\\debaser.site';
const HOME = 'G:\\DEBASER-HOST\\free-models';
const COPY = join(HOME, 'copy');
const TASK = 'DebaserFreeModels';

function run(file, args) {
  const out = spawnSync(file, args, { encoding: 'utf8', timeout: 180_000, windowsHide: true });
  const said = `${out.stdout ?? ''}${out.stderr ?? ''}`.trim();
  if (said) console.log(said);
  return out.status === 0;
}

const powershell = (script) => run('powershell', ['-NoProfile', '-NonInteractive', '-Command', script]);

const STOP = `
Stop-ScheduledTask -TaskName '${TASK}' -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*DEBASER-HOST*free-models*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
`;

if (process.argv.includes('--remove')) {
  powershell(`${STOP}
Unregister-ScheduledTask -TaskName '${TASK}' -Confirm:$false -ErrorAction SilentlyContinue
Write-Output 'removed'`);
  const modules = join(COPY, 'node_modules');
  // rmdir takes away the junction only, never what it points at.
  if (existsSync(modules) && lstatSync(modules).isSymbolicLink()) rmdirSync(modules);
} else {
  mkdirSync(HOME, { recursive: true });
  if (!existsSync(join(COPY, '.git'))) {
    run('git', ['-C', MAIN, 'fetch', '-q', 'origin']);
    if (!run('git', ['-C', MAIN, 'worktree', 'add', '--detach', COPY, 'origin/main'])) throw new Error('the copy of main could not be made');
  }
  copyFileSync(join(HERE, 'start.cjs'), join(HOME, 'start.cjs'));
  writeFileSync(
    join(HOME, 'start-hidden.vbs'),
    [
      `' Started at Windows sign-in by the scheduled task "${TASK}": runs start.cjs with no window.`,
      `' It keeps the free models' idle filler running (scripts/free-models in the copy beside it).`,
      'Set shell = CreateObject("WScript.Shell")',
      `shell.Run """C:\\Program Files\\nodejs\\node.exe"" ""${join(HOME, 'start.cjs')}""", 0, False`,
      '',
    ].join('\r\n'),
  );
  powershell(`${STOP}
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument '"${join(HOME, 'start-hidden.vbs')}"'
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName '${TASK}' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName '${TASK}'
Start-Sleep -Seconds 3
Get-ScheduledTask -TaskName '${TASK}' | ForEach-Object { Write-Output ('task: ' + $_.State) }`);
}
