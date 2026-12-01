# ANDROID APP (R1201-21), stage 1 step 1 on the gaming PC: the folder, downloads 1 and 2, checked then unpacked.
# Writes only inside G:\debaser-android\. Changes no setting, PATH, service, task or firewall rule.
$ErrorActionPreference = 'Stop'
$Root = 'G:\debaser-android'
$Out = Join-Path $Root 'out'

function Test-MayStart([double]$needGB, [string]$what) {
  if (Get-Process -Name 'League of Legends' -ErrorAction SilentlyContinue) { "STOP before '$what': a League match is on"; exit 20 }
  $locks = @(Get-ChildItem 'G:\debaser-worker\slots' -Filter '*.lock' -ErrorAction SilentlyContinue)
  if ($locks.Count -gt 0) { "STOP before '$what': the worker lane has $($locks.Count) job(s) in slots"; exit 21 }
  $availGB = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB
  if ($availGB - $needGB -lt 2) { "STOP before '$what': {0:N1} GB memory available, the step needs {1} GB and 2 GB stays free" -f $availGB, $needGB; exit 22 }
  "ok to start '$what': no match, no worker job, {0:N1} GB memory available" -f $availGB
}

function Get-Outside([string]$label) {
  # What exists outside the folder that the tools might touch. Read-only.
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

function Get-Checked([string]$name, [string]$url, [string]$sha256, [long]$bytes) {
  $file = Join-Path $Root "dl\$name"
  if (Test-Path $file) { Write-Host "already there: $name" } else {
    Test-MayStart 0.3 "download $name" | Write-Host
    $sw = [Diagnostics.Stopwatch]::StartNew()
    & curl.exe -sS -L --fail --retry 2 -o $file $url
    if ($LASTEXITCODE -ne 0) { Write-Host "DOWNLOAD FAILED: $name (curl $LASTEXITCODE)"; Remove-Item $file -ErrorAction SilentlyContinue; exit 30 }
    Write-Host ("downloaded $name in {0:N0} s" -f $sw.Elapsed.TotalSeconds)
  }
  $got = (Get-FileHash $file -Algorithm SHA256).Hash.ToLower()
  $len = (Get-Item $file).Length
  Write-Host "  size     $len bytes (publisher says $bytes)"
  Write-Host "  sha256   $got"
  Write-Host "  expected $sha256"
  if ($got -ne $sha256 -or $len -ne $bytes) { Write-Host "CHECKSUM OR SIZE MISMATCH: $name is deleted, nothing unpacked"; Remove-Item $file; exit 31 }
  Write-Host "  MATCH"
  Set-Content -Path "$file.sha256.txt" -Value "$sha256  $name  (compared $(Get-Date -Format o))" -Encoding ascii
  $file
}

foreach ($d in 'dl', 'jdk', 'gradle', 'sdk', 'gradle-home', 'android-home', 'avd', 'tmp', 'src', 'out', 'tools') { New-Item -ItemType Directory -Force -Path (Join-Path $Root $d) | Out-Null }
$before = Join-Path $Out 'outside-before-step1.txt'
if (-not (Test-Path $before)) { Get-Outside 'BEFORE step 1' | Set-Content $before -Encoding utf8 }
Get-Content $before

$jdkZip = Get-Checked 'OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip' 'https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.21.1%2B2/OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip' 'eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87' 191150540
$gradleZip = Get-Checked 'gradle-9.6.0-bin.zip' 'https://services.gradle.org/distributions/gradle-9.6.0-bin.zip' 'bbaeb2fef8710818cf0e261201dab964c572f92b942812df0c3620d62a529a01' 140681093

if (-not (Get-ChildItem (Join-Path $Root 'jdk') -Directory)) { Test-MayStart 0.5 'unpack the Java kit'; & tar.exe -xf $jdkZip -C (Join-Path $Root 'jdk'); if ($LASTEXITCODE -ne 0) { 'UNPACK FAILED: jdk'; exit 40 } }
if (-not (Get-ChildItem (Join-Path $Root 'gradle') -Directory)) { Test-MayStart 0.5 'unpack Gradle'; & tar.exe -xf $gradleZip -C (Join-Path $Root 'gradle'); if ($LASTEXITCODE -ne 0) { 'UNPACK FAILED: gradle'; exit 41 } }
$jdkHome = (Get-ChildItem (Join-Path $Root 'jdk') -Directory | Select-Object -First 1).FullName
$gradleHome = (Get-ChildItem (Join-Path $Root 'gradle') -Directory | Select-Object -First 1).FullName
"jdk unpacked at $jdkHome"
"gradle unpacked at $gradleHome"

# One small file that points the tools into the folder, for the one process that dot-sources it. Sets nothing system-wide.
$envFile = Join-Path $Root 'env.ps1'
@"
# Dot-source this in ONE PowerShell process: . G:\debaser-android\env.ps1
# It changes that process only. Nothing here is written to the machine's or the user's settings.
`$env:JAVA_HOME = '$jdkHome'
`$env:GRADLE_HOME = '$gradleHome'
`$env:GRADLE_USER_HOME = '$Root\gradle-home'
`$env:ANDROID_HOME = '$Root\sdk'
`$env:ANDROID_SDK_ROOT = '$Root\sdk'
`$env:ANDROID_USER_HOME = '$Root\android-home'
`$env:ANDROID_AVD_HOME = '$Root\avd'
`$env:TEMP = '$Root\tmp'
`$env:TMP = '$Root\tmp'
`$env:GRADLE_OPTS = '-Dorg.gradle.daemon=false -Djava.io.tmpdir=$Root\tmp -Duser.home=$Root\android-home -Dkotlin.daemon.enabled=false'
`$env:JAVA_TOOL_OPTIONS = '-Djava.io.tmpdir=$Root\tmp -Duser.home=$Root\android-home'
`$env:Path = '$jdkHome\bin;$gradleHome\bin;' + `$env:Path
"@ | Set-Content $envFile -Encoding ascii
"wrote $envFile"

Test-MayStart 1 'ask the Java kit and Gradle for their versions (no download, no build)'
. $envFile
$ErrorActionPreference = 'Continue'   # java prints its version on the error stream; that is not a failure
& cmd.exe /c "`"$jdkHome\bin\java.exe`" -version 2>&1" | ForEach-Object { "java: $_" }
& cmd.exe /c "`"$jdkHome\bin\keytool.exe`" -help 2>&1" | Select-Object -First 2 | ForEach-Object { "keytool: $_" }
& cmd.exe /c "`"$gradleHome\bin\gradle.bat`" --version 2>&1" | Where-Object { $_ -match 'Gradle|Kotlin|JVM|Launcher|Daemon|OS|Picked' } | ForEach-Object { "gradle: $_" }
$ErrorActionPreference = 'Stop'

'--- sizes on disk'
foreach ($d in 'dl', 'jdk', 'gradle', 'sdk', 'gradle-home', 'android-home', 'avd', 'tmp', 'src', 'out', 'tools') {
  $f = @(Get-ChildItem (Join-Path $Root $d) -Recurse -Force -File -ErrorAction SilentlyContinue)
  "{0,-13} {1,7:N1} MB in {2} files" -f $d, (($f | Measure-Object Length -Sum).Sum / 1MB), $f.Count
}
$all = @(Get-ChildItem $Root -Recurse -Force -File)
"TOTAL {0:N1} MB; G: free {1:N1} GB" -f (($all | Measure-Object Length -Sum).Sum / 1MB), ((Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='G:'").FreeSpace / 1GB)
$after = Join-Path $Out 'outside-after-step1.txt'
Get-Outside 'AFTER step 1' | Set-Content $after -Encoding utf8
Get-Content $after
'--- difference outside the folder (lines that changed, timestamps aside)'
$b = Get-Content $before | Select-Object -Skip 1; $a = Get-Content $after | Select-Object -Skip 1
$diff = Compare-Object $b $a
if ($diff) { $diff | ForEach-Object { "$($_.SideIndicator) $($_.InputObject)" } } else { 'NONE: every line outside the folder reads the same before and after' }
'STEP 1 END'
