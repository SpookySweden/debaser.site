# Registers the scheduled task DebaserAnimateDisk (PIXEL push 5; Luke 2026-12-06: "A: OK all of it").
# Every 5 minutes, as the signed-in user (no stored password, no elevation), priority 7 (below normal), no window.
$ErrorActionPreference = 'Stop'
$name = 'DebaserAnimateDisk'
if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) { Write-Output "$name already exists; not touched"; exit 3 }
$action = New-ScheduledTaskAction -Execute 'C:\Windows\System32\wscript.exe' -Argument '"G:\DEBASER-HOST\animate-disk-hidden.vbs"'
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(2) -RepetitionInterval (New-TimeSpan -Minutes 5)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 2) -Priority 7 -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
$desc = 'Every 5 min: I: free space into public.animate_disk (G:\DEBASER-HOST\animate-disk.cjs, log G:\DEBASER-HOST\logs\animate-disk.log). PIXEL push 5.'
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description $desc | Out-Null
$t = Get-ScheduledTask -TaskName $name
$i = Get-ScheduledTaskInfo -TaskName $name
Write-Output ("registered: state {0}, priority {1}, logon {2}, every {3}, for {4}, next run {5}" -f $t.State, $t.Settings.Priority, $t.Principal.LogonType, $t.Triggers[0].Repetition.Interval, ($(if ($t.Triggers[0].Repetition.Duration) { $t.Triggers[0].Repetition.Duration } else { 'ever' })), $i.NextRunTime.ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))
