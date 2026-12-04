# ANDROID APP (R1201-21): Luke signs the real app on SERVER with his own key. ONLY LUKE RUNS THIS (STAGE-1 6.4).
#
#   powershell -ExecutionPolicy Bypass -File <this file> -Unsigned <the unsigned .apk> -Out <the signed .apk to make>
#
# What it does, in order:
#   1. checks both files' places (the unsigned one exists, the signed one does not yet: nothing is overwritten);
#   2. runs apksigner from C:\debaser-sign, which ASKS FOR THE KEY'S PASSWORD itself (typed by Luke, never shown,
#      never stored, never passed on a command line) and reads I:\DEBASER\keys\debaser-os-release.p12;
#   3. checks the signed file and prints its PUBLIC certificate fingerprints (SHA-256 and SHA-1, for the Google Cloud
#      entry) and the file's size and sha256 (for the copy to the phone). Nothing secret is printed.
# It writes only the one signed file. It changes nothing else, and no session ever runs it.
param(
  [Parameter(Mandatory = $true)][string]$Unsigned,
  [Parameter(Mandatory = $true)][string]$Out
)
$ErrorActionPreference = 'Stop'
$Kit = 'C:\debaser-sign'
$Java = Join-Path $Kit 'jdk\bin\java.exe'
$Signer = Join-Path $Kit 'apksigner\lib\apksigner.jar'
$Key = 'I:\DEBASER\keys\debaser-os-release.p12'

foreach ($need in @($Java, $Signer)) { if (-not (Test-Path -LiteralPath $need)) { Write-Host "STOP: $need is missing"; exit 2 } }
if (-not (Test-Path -LiteralPath $Key)) { Write-Host "STOP: no key at $Key (make it first: STAGE-1 6.4)"; exit 2 }
if (-not (Test-Path -LiteralPath $Unsigned)) { Write-Host "STOP: $Unsigned is not there"; exit 2 }
if (Test-Path -LiteralPath $Out) { Write-Host "STOP: $Out already exists; give a new name (nothing is overwritten)"; exit 2 }

Write-Host "Signing $Unsigned"
Write-Host "apksigner now asks for the key's password: type it (nothing shows) and press Enter."
& $Java -jar $Signer sign --ks $Key --ks-key-alias debaser-os --out $Out $Unsigned
if ($LASTEXITCODE -ne 0) { Write-Host "STOP: signing did not work (apksigner exit $LASTEXITCODE); nothing was made"; exit 1 }

Write-Host ''
Write-Host 'Checking the signed file:'
# Under 'Stop', Windows PowerShell 5.1 would stop on any warning apksigner prints; its exit code decides instead.
$ErrorActionPreference = 'Continue'
$check = & $Java -jar $Signer verify --print-certs $Out 2>&1
if ($LASTEXITCODE -ne 0) { $check | ForEach-Object { Write-Host "  $_" }; Write-Host 'STOP: the signed file does not check out'; exit 1 }
$check | Where-Object { $_ -match 'certificate (DN|SHA-256 digest|SHA-1 digest)' } | ForEach-Object { Write-Host "  $_" }
$file = Get-Item -LiteralPath $Out
$hash = (Get-FileHash -LiteralPath $Out -Algorithm SHA256).Hash.ToLower()
Write-Host ("SIGNED: {0}  {1:N0} bytes  sha256 {2}" -f $file.FullName, $file.Length, $hash)
Write-Host 'Done. Tell the session "signed" (the lines above hold nothing secret).'
