# ANDROID APP (R1201-21): Luke's whole signing sitting in one double-click (C:\DEBASER-SETUP\RUN-ME-android-sign.cmd).
# ONLY LUKE RUNS THIS. No session runs it, types into it, or reads the key file.
#
# What it does, in order (each step says what it is about to do, and the key's password is typed by Luke only):
#   1. If there is no key yet in I:\DEBASER\keys, makes it with the Java kit in C:\debaser-sign: keytool asks for a new
#      password twice. Then it opens the folder so the key can be copied to the USB stick.
#   2. Signs the newest unsigned app (I:\DEBASER\android\debaser-os-0.1.0-unsigned.apk) with sign-real.ps1, which asks
#      for the password once and checks the signed file. An earlier signed file is renamed, never overwritten.
#   3. Copies the signed file to the phone's Downloads over the ssh door the phone opens while Termux runs (the route
#      used for test-C), and reads its sha256 back on the phone. If the phone cannot be reached, it says where the file is.
#   4. Shows the Google entry to make (the SHA-1 is filled in) and can open the page. Then the install and test steps.
# Nothing secret is written anywhere: the result file holds sizes, checksums and the PUBLIC certificate fingerprints.
param([switch]$Check)
# Windows PowerShell 5.1 turns a program's error output into a stopping error under 'Stop', so the programs here are
# checked by their exit codes instead.
$ErrorActionPreference = 'Continue'
$Kit = 'C:\debaser-sign'
$Java = Join-Path $Kit 'jdk\bin\java.exe'
$Keytool = Join-Path $Kit 'jdk\bin\keytool.exe'
$Signer = Join-Path $Kit 'apksigner\lib\apksigner.jar'
$Keys = 'I:\DEBASER\keys'
$Key = Join-Path $Keys 'debaser-os-release.p12'
$Here = 'I:\DEBASER\android'
$SignReal = Join-Path $Here 'sign-real.ps1'
$Unsigned = Join-Path $Here 'debaser-os-0.1.0-unsigned.apk'
$Signed = Join-Path $Here 'debaser-os-0.1.0.apk'
$PhoneName = 'debaser-os-0.1.0.apk'
$Result = 'C:\DEBASER-SETUP\android-sign-result.txt'
$TestDebugSha1 = '03:06:DD:71:0A:C4:1C:C5:B2:A0:32:D9:FB:24:5E:BB:D7:98:76:E4'

function Say([string]$text) { Write-Host $text }
function Step([string]$text) { Write-Host ''; Write-Host "==== $text" -ForegroundColor Yellow }
function Ask([string]$question) {
  $answer = Read-Host "$question [Y/N]"
  return $answer -match '^\s*[Yy]'
}
function Stop-Here([string]$why) {
  Write-Host ''
  Write-Host "STOPPED: $why" -ForegroundColor Red
  Write-Host 'Nothing else was done. You can double-click RUN-ME-android-sign.cmd again at any time.'
  exit 1
}

Say 'DEBASER_OS ON YOUR PHONE: make the key (first time only), sign the app, put it on your phone.'
Say 'You type the key''s password yourself; nothing shows while you type, and it is never saved.'

foreach ($need in @($Java, $Keytool, $Signer, $SignReal, $Unsigned)) {
  if (-not (Test-Path -LiteralPath $need)) { Stop-Here "$need is missing. Tell the coordinator." }
}
if ($Check) {
  # For a session: are the parts in place? It never makes a key, signs, copies or reads the key file.
  Say "kit, sign-real.ps1 and $Unsigned are in place"
  Say ('key: ' + $(if (Test-Path -LiteralPath $Key) { 'there' } else { 'not made yet' }))
  & ssh -o ConnectTimeout=10 -o BatchMode=yes phone 'echo reached' 2>$null | Out-Null
  Say ('phone: ' + $(if ($LASTEXITCODE -eq 0) { 'answers' } else { 'does not answer now (Termux closed or off the Wi-Fi)' }))
  $sha1Test = '0123456789abcdef0123456789abcdef01234567'
  Say ('SHA-1 written as: ' + ((($sha1Test.ToUpper() -split '(..)' | Where-Object { $_ }) -join ':')))
  exit 0
}

# ---- 1. the key ------------------------------------------------------------------------------------------------
Step '1 of 4: YOUR KEY'
if (Test-Path -LiteralPath $Key) {
  Say "Your key is already there: $Key (it is used as it is)."
} else {
  Say "There is no key yet. It will be made at $Key."
  Say 'Pick a password and keep it safe. Lose the key or its password and the app can never be updated in place,'
  Say 'only removed and installed fresh.'
  if (-not (Ask 'Make the key now?')) { Stop-Here 'no key made (you said no).' }
  New-Item -ItemType Directory -Force -Path $Keys | Out-Null
  Say 'keytool now asks for a NEW password, then the same again:'
  & $Keytool -genkeypair -storetype PKCS12 -keystore $Key -alias debaser-os -keyalg RSA -keysize 4096 -validity 10000 -dname 'CN=DEBASER'
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $Key)) { Stop-Here 'the key was not made (keytool said no; the two passwords may not have matched).' }
  Say "Made: $Key"
  Say 'Now copy that file to your USB stick. The folder opens for you.'
  Start-Process explorer.exe -ArgumentList "/select,`"$Key`""
  Read-Host 'Press Enter once it is copied (or now, and copy it later)' | Out-Null
}

# ---- 2. sign -----------------------------------------------------------------------------------------------------
Step '2 of 4: SIGN THE APP'
if (Test-Path -LiteralPath $Signed) {
  $kept = Join-Path $Here ('debaser-os-0.1.0-signed-before-{0}.apk' -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
  Rename-Item -LiteralPath $Signed -NewName (Split-Path $kept -Leaf)
  Say "An earlier signed file was kept as $kept"
}
& $SignReal -Unsigned $Unsigned -Out $Signed
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $Signed)) { Stop-Here 'signing did not work (a wrong password is the usual reason). Nothing was copied.' }
$certs = & $Java -jar $Signer verify --print-certs $Signed 2>&1
if ($LASTEXITCODE -ne 0) { Stop-Here 'the signed file does not check out.' }
$sha1 = ($certs | Where-Object { $_ -match 'certificate SHA-1 digest: ([0-9a-f]{40})' } | Select-Object -First 1) -replace '.*digest: ', ''
if ($sha1 -notmatch '^[0-9a-f]{40}$') { Stop-Here 'the signed file''s certificate could not be read.' }
$sha1Colons = (($sha1.ToUpper() -split '(..)' | Where-Object { $_ }) -join ':')
$size = (Get-Item -LiteralPath $Signed).Length
$hash = (Get-FileHash -LiteralPath $Signed -Algorithm SHA256).Hash.ToLower()
$unsignedHash = (Get-FileHash -LiteralPath $Unsigned -Algorithm SHA256).Hash.ToLower()

# ---- 3. the phone ------------------------------------------------------------------------------------------------
Step '3 of 4: PUT IT ON YOUR PHONE'
Say 'On your phone, on the same Wi-Fi as this computer: open Termux (that opens the door this computer uses).'
$phone = 'not copied'
while ($true) {
  Read-Host 'Press Enter once Termux is open' | Out-Null
  & ssh -o ConnectTimeout=10 -o BatchMode=yes phone 'echo reached' 2>$null | Out-Null
  if ($LASTEXITCODE -eq 0) { break }
  Say 'The phone did not answer. Check it is on the home Wi-Fi and Termux is open (bring it to the front once).'
  if (-not (Ask 'Try again?')) { break }
}
if ($LASTEXITCODE -eq 0) {
  Say "Copying $PhoneName to your phone's Downloads..."
  & scp -o ConnectTimeout=10 -o BatchMode=yes -q $Signed "phone:storage/downloads/$PhoneName"
  if ($LASTEXITCODE -eq 0) {
    $back = (& ssh -o ConnectTimeout=10 -o BatchMode=yes phone "sha256sum storage/downloads/$PhoneName" 2>$null) -split '\s+' | Select-Object -First 1
    if ($back -eq $hash) { $phone = 'copied, sha256 read back on the phone and matching'; Say 'On your phone, checked: the copy is exact.' }
    else { $phone = "copied, but the phone read back '$back'"; Write-Host 'The copy on the phone does not match. Do not install it; tell the coordinator.' -ForegroundColor Red }
  } else {
    $phone = 'copy failed'
    Say 'The copy did not work.'
  }
}
if ($phone -eq 'not copied' -or $phone -eq 'copy failed') {
  Say "The signed app is here: $Signed"
  Say 'Copy it to the phone''s Downloads another way (a USB cable), or run this again later: the key and password are asked again, nothing is lost.'
}

# The result, for the sessions: nothing secret in it.
@(
  "android sign result, $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
  "unsigned: $Unsigned sha256 $unsignedHash"
  "signed:   $Signed $size bytes sha256 $hash"
  "certificate SHA-1 (public): $sha1Colons"
  "phone: $phone"
) | Set-Content -LiteralPath $Result -Encoding ascii

# ---- 4. Google, install, test ------------------------------------------------------------------------------------
Step '4 of 4: LET GOOGLE KNOW THE APP, THEN INSTALL'
Say 'In your browser: the Google Cloud project that holds the site''s Google sign-in > APIs & Services > Credentials >'
Say '+ CREATE CREDENTIALS > OAuth client ID > Application type: Android. Fill in:'
Say '   Name: DEBASER_OS'
Say '   Package name: site.debaser.os'
Say "   SHA-1: $sha1Colons"
Say 'CREATE. Nothing else changes; the site''s own Google sign-in is untouched.'
Say "Optional (lets test builds sign in too): the same again with Name DEBASER TEST, package site.debaser.os.debug, SHA-1 $TestDebugSha1"
Say 'Google can take a few minutes to accept a new entry.'
if (Ask 'Open that page now?') { Start-Process 'https://console.cloud.google.com/apis/credentials' }
Say ''
Say "INSTALL, on your phone: Files > Downloads > $PhoneName > Install. If asked, let Files install apps; if Play Protect"
Say 'warns about an unknown app, choose "Install anyway". An app called DEBASER appears with your yellow icon.'
Say 'Then the test lines: the coordinator has them (18 short yes/no checks).'
Say ''
Say "Done. What happened is written in $Result (nothing secret in it): tell the coordinator ""signed""."
