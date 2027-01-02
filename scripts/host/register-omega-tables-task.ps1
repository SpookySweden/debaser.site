# Sets up THE TRUE MAP's daily tables on SERVER (omega-tables-daily.cjs beside this file says exactly what a day does): copies that file to the host's folder and adds the task DebaserOmegaTables, 05:50 every day, as the signed-in user (no stored
# password, no elevation), below normal, no window. The settings (omega-tables.json there) have to be there first.
# Stop it: schtasks /change /tn DebaserOmegaTables /disable
$ErrorActionPreference = 'Stop'
$name = 'DebaserOmegaTables'
$there = 'G:\DEBASER-HOST'
if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) { Write-Output "$name already exists; not touched"; exit 3 }
if (-not (Test-Path "$there\omega-tables.json")) { Write-Output "no $there\omega-tables.json: nothing was done"; exit 1 }
Copy-Item "$PSScriptRoot\omega-tables-daily.cjs" "$there\omega-tables-daily.cjs" -Force
Copy-Item "$PSScriptRoot\omega-tables-hidden.vbs" "$there\omega-tables-hidden.vbs" -Force
$action = New-ScheduledTaskAction -Execute 'C:\Windows\System32\wscript.exe' -Argument "`"$there\omega-tables-hidden.vbs`""
$trigger = New-ScheduledTaskTrigger -Daily -At '05:50'
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 20) -Priority 7 -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description "THE TRUE MAP's tables for the next two days ($there\omega-tables-daily.cjs, log $there\logs\omega-tables.log). Stop: schtasks /change /tn $name /disable" | Out-Null
$i = Get-ScheduledTaskInfo -TaskName $name
Write-Output "registered: $name, next run $($i.NextRunTime)"
