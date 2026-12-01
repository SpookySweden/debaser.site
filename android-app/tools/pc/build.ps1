# ANDROID APP (R1201-21): one build of the shell on the gaming PC, inside G:\debaser-android\ only.
#   build.ps1 -Run <n> [-Target selftest|local|live] [-Tasks "assembleDebug"] [-WriteMetadata]
# Takes the sources from tmp\src.tar (sent from SERVER), never keeps a key, changes nothing outside the folder.
param(
  [Parameter(Mandatory = $true)][string]$Run,
  [string]$Target = 'selftest',
  [string]$Tasks = 'assembleDebug',
  [switch]$WriteMetadata,
  # Set when started through G:\debaser-worker\pc-step.cjs (the coordinator's shared gate, 2026-12-01 18:11Z): the
  # gate owns the slots, so this script's own "a worker job is running" test is left to it (it would otherwise see
  # this very step's slot). The League and memory tests stay, as a second check.
  [switch]$UnderPcStep
)
$ErrorActionPreference = 'Stop'
$Root = 'G:\debaser-android'
$Out = Join-Path $Root 'out'
$Src = Join-Path $Root 'src'

function Test-MayStart([double]$needGB, [string]$what) {
  if (Get-Process -Name 'League of Legends' -ErrorAction SilentlyContinue) { Write-Host "STOP before '$what': a League match is on"; exit 20 }
  $locks = @(Get-ChildItem 'G:\debaser-worker\slots' -Filter '*.lock' -ErrorAction SilentlyContinue)
  if ($locks.Count -gt 0 -and -not $UnderPcStep) { Write-Host "STOP before '$what': the worker lane has $($locks.Count) job(s) in slots"; exit 21 }
  $availGB = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB
  if ($availGB - $needGB -lt 2) { Write-Host ("STOP before '$what': {0:N1} GB memory available, the step needs {1} GB and 2 GB stays free" -f $availGB, $needGB); exit 22 }
  Write-Host ("ok to start '$what': no match, no worker job, {0:N1} GB memory available" -f $availGB)
}

function Get-Outside {
  $lines = @()
  foreach ($d in '.android', '.gradle', '.kotlin', '.m2') {
    $p = Join-Path $env:USERPROFILE $d
    if (Test-Path $p) {
      $items = @(Get-ChildItem $p -Recurse -Force -ErrorAction SilentlyContinue)
      $bytes = ($items | Where-Object { -not $_.PSIsContainer } | Measure-Object Length -Sum).Sum
      $lines += "home\$d exists: $($items.Count) items, $bytes bytes"
    } else { $lines += "home\$d does not exist" }
  }
  $mPath = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment').Path
  $uPath = (Get-ItemProperty 'HKCU:\Environment' -ErrorAction SilentlyContinue).Path
  $lines += "machine PATH length $($mPath.Length); user PATH length $($uPath.Length)"
  $mEnv = (Get-Item 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment').GetValueNames() | Sort-Object
  $uEnv = (Get-Item 'HKCU:\Environment').GetValueNames() | Sort-Object
  $lines += "environment names: $($mEnv -join ',') | $($uEnv -join ',')"
  $lines
}

Test-MayStart 2.0 "build run $Run"
$before = Get-Outside

# ---- fresh sources, keeping only the build's own caches
$tar = Join-Path $Root 'tmp\src.tar'
if (-not (Test-Path $tar)) { Write-Host 'STOP: no tmp\src.tar sent'; exit 10 }
Get-ChildItem $Src -Force | Where-Object { $_.Name -notin @('.gradle', 'build', 'app') } | Remove-Item -Recurse -Force
if (Test-Path (Join-Path $Src 'app')) { Get-ChildItem (Join-Path $Src 'app') -Force | Where-Object { $_.Name -ne 'build' } | Remove-Item -Recurse -Force }
& tar.exe -xf $tar -C $Src
if ($LASTEXITCODE -ne 0) { Write-Host 'STOP: the sources did not unpack'; exit 11 }
Remove-Item $tar
Set-Content -Path (Join-Path $Src 'local.properties') -Value ('sdk.dir=' + ((Join-Path $Root 'sdk') -replace '\\', '\\' -replace ':', '\:')) -Encoding ascii

. (Join-Path $Root 'env.ps1')
Set-Location $Src
$log = Join-Path $Out "build-$Run.txt"
$args = @('--no-daemon', '--console=plain', '--stacktrace', "-PdebaserTarget=$Target") + ($Tasks -split ' ')
if ($WriteMetadata) { $args = @('--write-verification-metadata', 'sha256') + $args }
Write-Host "gradle $($args -join ' ')"
$sw = [Diagnostics.Stopwatch]::StartNew()
$ErrorActionPreference = 'Continue'
& cmd.exe /c "gradle $($args -join ' ') 2>&1" | Set-Content $log -Encoding utf8
$code = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
Write-Host ("gradle exit $code after {0:N0} s; full log out\build-$Run.txt" -f $sw.Elapsed.TotalSeconds)

$lines = Get-Content $log
$errors = @($lines | Where-Object { $_ -match '^e: |^w: |error:|FAILURE|What went wrong|BUILD (SUCCESSFUL|FAILED)|Could not|> ' })
Write-Host "--- errors and warnings ($($errors.Count) lines):"
$errors | Select-Object -First 80 | ForEach-Object { Write-Host "  $_" }

$apks = @(Get-ChildItem (Join-Path $Src 'app\build\outputs\apk') -Recurse -Filter '*.apk' -ErrorAction SilentlyContinue)
foreach ($a in $apks) { Write-Host ("install file: {0}  {1:N0} bytes  sha256 {2}" -f $a.FullName.Substring($Root.Length), $a.Length, (Get-FileHash $a.FullName -Algorithm SHA256).Hash.ToLower()) }

$gh = Get-ChildItem (Join-Path $Root 'gradle-home') -Recurse -Force -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum
Write-Host ("gradle-home (the libraries and the build's caches): {0:N1} MB, {1} files" -f ($gh.Sum / 1MB), $gh.Count)
if ($gh.Sum -gt 1.5GB) { Write-Host 'OVER THE 1.5 GB STOP: report before anything else' }
$ah = Get-ChildItem (Join-Path $Root 'android-home') -Recurse -Force -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum
Write-Host ("android-home: {0:N1} MB, {1} files" -f ($ah.Sum / 1MB), $ah.Count)

$after = Get-Outside
$diff = Compare-Object $before $after
if ($diff) { Write-Host '--- CHANGED OUTSIDE THE FOLDER:'; $diff | ForEach-Object { Write-Host "  $($_.SideIndicator) $($_.InputObject)" } } else { Write-Host 'outside the folder: unchanged (home .android/.gradle/.kotlin/.m2, PATH, environment)' }
Write-Host ("G: free {0:N1} GB" -f ((Get-PSDrive G).Free / 1GB))
Write-Host "BUILD RUN $Run DONE (gradle exit $code)"
exit $code
