/*
 * FREE MODELS: puts the GPU guard on the gaming PC (run on SERVER). Luke's OK, 2026-11-30: "Yes, starts at sign-in".
 *   node scripts/free-models/pc-guard/install.mjs            copy the guard, add the sign-in task, start it
 *   node scripts/free-models/pc-guard/install.mjs --remove   stop it and delete the task (its files stay)
 * One scheduled task under the PC's own signed-in user, no window, no admin rights, no firewall or network change.
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const HOST = process.env.FM_PC_HOST ?? 'gaming-pc';
const DIR = 'G:\\debaser-worker\\free-models';
const TASK = 'DEBASER free models guard';

function powershell(script) {
  const out = spawnSync('ssh', ['-o', 'BatchMode=yes', HOST, 'powershell -NoProfile -Command -'], { encoding: 'utf8', input: `${script}\n`, timeout: 60_000, windowsHide: true });
  process.stdout.write(out.stdout ?? '');
  if (out.stderr?.trim()) process.stdout.write(out.stderr);
  if (out.status !== 0) throw new Error(`the PC answered ${out.status}`);
}

const STOP = `
Stop-ScheduledTask -TaskName '${TASK}' -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*guard-service.cjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
`;

if (process.argv.includes('--remove')) {
  powershell(`${STOP}
Unregister-ScheduledTask -TaskName '${TASK}' -Confirm:$false -ErrorAction SilentlyContinue
Write-Output 'removed'`);
} else {
  powershell(`New-Item -ItemType Directory -Force '${DIR}' | Out-Null`);
  const copy = spawnSync('scp', ['-q', join(HERE, 'guard-service.cjs'), `${HOST}:${DIR.replaceAll('\\', '/')}/guard-service.cjs`], { windowsHide: true, timeout: 60_000 });
  if (copy.status !== 0) throw new Error('the guard could not be copied');
  powershell(`${STOP}
$node = (Get-Command node).Source
# Asked of Windows itself: over SSH the environment says WORKGROUP, which is not an account.
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute "$env:SystemRoot\\System32\\conhost.exe" -Argument ('--headless "' + $node + '" "${DIR}\\guard-service.cjs"') -WorkingDirectory '${DIR}'
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName '${TASK}' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName '${TASK}'
Start-Sleep -Seconds 8
Get-ScheduledTask -TaskName '${TASK}' | ForEach-Object { Write-Output ('task: ' + $_.State) }
Get-Content '${DIR}\\status.json' -ErrorAction SilentlyContinue`);
}
