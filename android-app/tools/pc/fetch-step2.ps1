# ANDROID APP (R1201-21), stage 1 step 2 on the gaming PC: rows 3 to 6 and the licence, under Luke's yes
# (2026-12-01, "Yes, accept it"). Writes only inside G:\debaser-android\. Changes no setting, PATH, service, task or firewall rule.
# The licence is answered ONLY if the tools ask for exactly one licence, android-sdk-license (the stable one).
$ErrorActionPreference = 'Stop'
$Root = 'G:\debaser-android'
$Out = Join-Path $Root 'out'
$Sdk = Join-Path $Root 'sdk'

function Test-MayStart([double]$needGB, [string]$what) {
  if (Get-Process -Name 'League of Legends' -ErrorAction SilentlyContinue) { Write-Host "STOP before '$what': a League match is on"; exit 20 }
  $locks = @(Get-ChildItem 'G:\debaser-worker\slots' -Filter '*.lock' -ErrorAction SilentlyContinue)
  if ($locks.Count -gt 0) { Write-Host "STOP before '$what': the worker lane has $($locks.Count) job(s) in slots"; exit 21 }
  $availGB = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB
  if ($availGB - $needGB -lt 2) { Write-Host ("STOP before '$what': {0:N1} GB memory available, the step needs {1} GB and 2 GB stays free" -f $availGB, $needGB); exit 22 }
  Write-Host ("ok to start '$what': no match, no worker job, {0:N1} GB memory available" -f $availGB)
}

function Get-Outside([string]$label) {
  $lines = @("=== $label " + (Get-Date -Format o))
  foreach ($d in '.android', '.gradle', '.kotlin', '.m2') {
    $p = Join-Path $env:USERPROFILE $d
    if (Test-Path $p) {
      $items = @(Get-ChildItem $p -Recurse -Force -ErrorAction SilentlyContinue)
      $bytes = ($items | Where-Object { -not $_.PSIsContainer } | Measure-Object Length -Sum).Sum
      $newest = ($items | Sort-Object LastWriteTime -Descending | Select-Object -First 1).LastWriteTime
      $lines += "home\$d exists: $($items.Count) items, $bytes bytes, newest write $newest"
    } else { $lines += "home\$d does not exist" }
  }
  $temp = Join-Path $env:LOCALAPPDATA 'Temp'
  $t = @(Get-ChildItem $temp -Recurse -Force -File -ErrorAction SilentlyContinue)
  $lines += "AppData\Local\Temp: $($t.Count) files, $(($t | Measure-Object Length -Sum).Sum) bytes"
  $mPath = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment').Path
  $uPath = (Get-ItemProperty 'HKCU:\Environment' -ErrorAction SilentlyContinue).Path
  $sha = [Security.Cryptography.SHA256]::Create()
  $h = { param($s) ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes([string]$s))) -replace '-', '').Substring(0, 16) }
  $lines += "machine PATH: $(($mPath -split ';').Count) entries, fingerprint $(& $h $mPath)"
  $lines += "user PATH: $(($uPath -split ';').Count) entries, fingerprint $(& $h $uPath)"
  $mEnv = (Get-Item 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment').GetValueNames() | Sort-Object
  $uEnv = (Get-Item 'HKCU:\Environment').GetValueNames() | Sort-Object
  $lines += "machine environment names: $($mEnv -join ',')"
  $lines += "user environment names: $($uEnv -join ',')"
  $lines += "any JAVA/ANDROID/GRADLE name set: " + [bool](@($mEnv + $uEnv) -match 'JAVA|ANDROID|GRADLE')
  $lines
}

$before = Join-Path $Out 'outside-before-step2.txt'
if (-not (Test-Path $before)) { Get-Outside 'BEFORE step 2' | Set-Content $before -Encoding utf8 }

# ---- row 3: the command-line tools, fetched by the direct link (Luke's licence yes covers this), checked twice.
$name = 'commandlinetools-win-15859902_latest.zip'
$zip = Join-Path $Root "dl\$name"
$wantBytes = 155655386
$wantSha256 = '90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a'
$wantSha1 = 'b9862337a13e2809a5159dc3a08d058091bd59f6'
if (-not (Test-Path $zip)) {
  Test-MayStart 0.3 "download $name"
  $sw = [Diagnostics.Stopwatch]::StartNew()
  & curl.exe -sS -L --fail --retry 2 -A 'curl/8' -o $zip "https://dl.google.com/android/repository/$name"
  if ($LASTEXITCODE -ne 0) { Write-Host "DOWNLOAD FAILED: $name (curl $LASTEXITCODE)"; Remove-Item $zip -ErrorAction SilentlyContinue; exit 30 }
  Write-Host ("downloaded $name in {0:N0} s" -f $sw.Elapsed.TotalSeconds)
}
$len = (Get-Item $zip).Length
$got256 = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
$got1 = (Get-FileHash $zip -Algorithm SHA1).Hash.ToLower()
Write-Host "  size   $len bytes (publisher's package list: $wantBytes)"
Write-Host "  sha256 $got256 (download page: $wantSha256)"
Write-Host "  sha1   $got1 (package list: $wantSha1)"
if ($len -ne $wantBytes -or $got256 -ne $wantSha256 -or $got1 -ne $wantSha1) { Write-Host "MISMATCH: $name deleted, nothing unpacked"; Remove-Item $zip; exit 31 }
Write-Host '  MATCH (size, sha256 and sha1)'
Set-Content -Path "$zip.sha256.txt" -Value "$wantSha256  $name  sha1 $wantSha1  (compared $(Get-Date -Format o))" -Encoding ascii

$latest = Join-Path $Sdk 'cmdline-tools\latest'
if (-not (Test-Path $latest)) {
  Test-MayStart 0.3 'unpack the command-line tools'
  $unpack = Join-Path $Root 'tmp\clt'
  if (Test-Path $unpack) { Remove-Item $unpack -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $unpack | Out-Null
  & tar.exe -xf $zip -C $unpack
  if ($LASTEXITCODE -ne 0) { Write-Host 'UNPACK FAILED: command-line tools'; exit 40 }
  New-Item -ItemType Directory -Force -Path (Join-Path $Sdk 'cmdline-tools') | Out-Null
  Move-Item (Join-Path $unpack 'cmdline-tools') $latest
  Remove-Item $unpack -Recurse -Force
}
Write-Host "command-line tools at $latest"

# ---- the folder's own tools, for this one process only.
. (Join-Path $Root 'env.ps1')
$sdkm = Join-Path $latest 'bin\sdkmanager.bat'
$pkgs = @('platform-tools', 'platforms;android-36', 'build-tools;36.0.0')
$common = @("--sdk_root=$Sdk", '--channel=0')

# ---- first pass: answer NOTHING (empty input means "no"), to see which licences the three packages want.
Test-MayStart 0.8 'ask which licences rows 4 to 6 want'
$ErrorActionPreference = 'Continue'
$ask = Join-Path $Out 'sdkmanager-licence-question.txt'
'' | & cmd.exe /c "`"$sdkm`" $($common -join ' ') `"$($pkgs -join '" "')`" 2>&1" | Set-Content $ask -Encoding utf8
$text = Get-Content $ask -Raw
$licences = @([regex]::Matches($text, '(?m)^\s*License ([A-Za-z0-9._-]+):') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
Write-Host "licences asked for: $($licences -join ', ')"
if (Test-Path (Join-Path $Sdk 'platforms\android-36')) { Write-Host 'NOTE: something was installed without an answer?' }
if ($licences.Count -ne 1 -or $licences[0] -ne 'android-sdk-license') {
  Write-Host 'STOP: the tools want a licence other than (or besides) android-sdk-license. Nothing is answered.'
  Get-Content $ask | Select-Object -Last 40
  exit 50
}

# ---- second pass: Luke's yes, given once, for that one licence.
Test-MayStart 1.0 'install rows 4 to 6'
$log = Join-Path $Out 'sdkmanager-install.txt'
$sw = [Diagnostics.Stopwatch]::StartNew()
"y`n" | & cmd.exe /c "`"$sdkm`" $($common -join ' ') `"$($pkgs -join '" "')`" 2>&1" | Set-Content $log -Encoding utf8
Write-Host ("sdkmanager finished in {0:N0} s" -f $sw.Elapsed.TotalSeconds)
$ErrorActionPreference = 'Stop'
Get-Content $log | Where-Object { $_ -match 'License|Accept|Install|Unzip|Done|Warning|Error|Fail|sha|checksum' } | Select-Object -Last 30 | ForEach-Object { Write-Host "  | $_" }

Write-Host 'licence files written:'
Get-ChildItem (Join-Path $Sdk 'licenses') -File -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "  $($_.Name): $((Get-Content $_.FullName -Raw).Trim() -replace '\s+', ' ')" }

$ErrorActionPreference = 'Continue'
Write-Host 'installed, as the tools list them:'
& cmd.exe /c "`"$sdkm`" --sdk_root=$Sdk --list_installed 2>&1" | ForEach-Object { Write-Host "  $_" }
$ErrorActionPreference = 'Stop'

$after = Join-Path $Out 'outside-after-step2.txt'
Get-Outside 'AFTER step 2' | Set-Content $after -Encoding utf8
Write-Host '--- outside the folder, before vs after:'
Compare-Object (Get-Content $before | Select-Object -Skip 1) (Get-Content $after | Select-Object -Skip 1) | ForEach-Object { Write-Host "  $($_.SideIndicator) $($_.InputObject)" }
Write-Host 'folder sizes:'
Get-ChildItem $Root -Force | ForEach-Object { $s = (Get-ChildItem $_.FullName -Recurse -Force -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum); Write-Host ("  {0,-14} {1,8:N1} MB  {2} files" -f $_.Name, ($s.Sum / 1MB), $s.Count) }
Write-Host ("G: free {0:N1} GB" -f ((Get-PSDrive G).Free / 1GB))
Write-Host 'STEP 2 DONE'
