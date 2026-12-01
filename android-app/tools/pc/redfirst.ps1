# ANDROID APP (R1201-21): prove the committed checksum list is really checked. One wrong checksum (webkit's .aar)
# must make dependency resolution fail; then the true list is put back and the same command must pass.
# Inside G:\debaser-android\ only; offline (nothing fetched).
$ErrorActionPreference = 'Stop'
$Root = 'G:\debaser-android'
if (Get-Process -Name 'League of Legends' -ErrorAction SilentlyContinue) { Write-Host 'STOP: a League match is on'; exit 20 }
if (@(Get-ChildItem 'G:\debaser-worker\slots' -Filter '*.lock' -ErrorAction SilentlyContinue).Count -gt 0) { Write-Host 'STOP: worker job in slots'; exit 21 }
$availGB = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB
if ($availGB -lt 4) { Write-Host ("STOP: {0:N1} GB memory available" -f $availGB); exit 22 }

. (Join-Path $Root 'env.ps1')
$src = Join-Path $Root 'src'
$meta = Join-Path $src 'gradle\verification-metadata.xml'
$goodBytes = [IO.File]::ReadAllBytes($meta)
$good = [Text.Encoding]::UTF8.GetString($goodBytes)
$true1 = 'f15a0bd7d51f4bb8dffdd3a2cf5829f9a7de9ad4ba2682fa85d619032050581f'
if (-not $good.Contains($true1)) { Write-Host 'STOP: the webkit .aar checksum is not in the list'; exit 30 }
$bad = $good.Replace($true1, ('0' * 64))
Set-Location $src
$cmd = 'gradle --no-daemon --console=plain --offline -PdebaserTarget=selftest :app:assembleRelease'
try {
  [IO.File]::WriteAllText($meta, $bad)
  $ErrorActionPreference = 'Continue'
  $out = & cmd.exe /c "$cmd 2>&1"
  $codeBad = $LASTEXITCODE
  Write-Host "WITH ONE WRONG CHECKSUM: gradle exit $codeBad"
  $out | Where-Object { $_ -match 'verification failed|webkit-1.18.0.aar|expected|BUILD (FAILED|SUCCESSFUL)' } | Select-Object -First 8 | ForEach-Object { Write-Host "  $_" }
} finally {
  [IO.File]::WriteAllBytes($meta, $goodBytes)
}
$out2 = & cmd.exe /c "$cmd 2>&1"
$codeGood = $LASTEXITCODE
Write-Host "WITH THE TRUE LIST PUT BACK: gradle exit $codeGood"
$out2 | Where-Object { $_ -match 'BUILD (FAILED|SUCCESSFUL)' } | ForEach-Object { Write-Host "  $_" }
$same = (Get-FileHash $meta -Algorithm SHA256).Hash
Write-Host "list on the PC now sha256 $same"
