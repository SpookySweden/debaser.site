# THE PHONE PINGS KEY (R1130-71, the site's own web pings; Luke's OK 2026-12-05: "Yes, with @block65 (Recommended)", and
# "as one click as possible"). Started by RUN-ME-pings-key.cmd.
#
# What it does, and nothing else:
#  1. makes the site's ping signature, a VAPID key pair (P-256, the standard web push shape: the public half as 65 raw bytes,
#     the private half as its 32-byte number, both base64url), with Windows' own cryptography.
#  2. writes two lines, VAPID_PUBLIC_KEY=... and VAPID_PRIVATE_KEY=..., into G:\debaser.site\.env.local (the sessions' copy)
#     and into G:\DEBASER-HOST\site.env (what the live site reads), after a copy of each file as it was. Older lines of those
#     names are replaced; every other line is left exactly as it was. The values are never shown, printed or logged.
#  3. asks whether to rebuild the site now (the site reads the key when it starts), and if you say Y, starts the same task as
#     RUN-ME-rebuild-site.cmd.
#  4. writes C:\DEBASER-SETUP\pings-key-done.txt with the time ONLY (never a key), which ticks the item on Luke's list.
# There is no lock word to place: the database makes its own inside its vault (the phone pings migration).
# A new pair stops the pings to phones that turned PING THIS PHONE on before (they turn it on again), so it asks first.
# The parameters are for testing on copies only.
param(
  [string]$EnvFile = 'C:\DRIVES\G\debaser.site\.env.local',
  [string]$SiteEnv = 'G:\DEBASER-HOST\site.env',
  [string]$Done = 'C:\DEBASER-SETUP\pings-key-done.txt',
  [ValidateSet('ask', 'yes', 'no')][string]$Replace = 'ask',
  [ValidateSet('ask', 'yes', 'no')][string]$Rebuild = 'ask'
)

$ErrorActionPreference = 'Stop'
$PUB = 'VAPID_PUBLIC_KEY'
$PRIV = 'VAPID_PRIVATE_KEY'

function Ask-YesNo([string]$question, [string]$given) {
  if ($given -ne 'ask') { return ($given -eq 'yes') }
  $a = Read-Host -Prompt "$question (Y/N)"
  return ($a.Trim() -match '^[Yy]')
}

# Keeps the window open for Luke to read; a test (both answers given) closes at once.
function Close-Window { if ($Replace -eq 'ask' -or $Rebuild -eq 'ask') { Read-Host 'Press Enter to close this window' | Out-Null } }

# Reads a text file and how it was written (line ending, BOM), so it can be written back the same way.
function Read-Text([string]$path) {
  $bytes = [IO.File]::ReadAllBytes($path)
  $bom = ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF)
  $text = (New-Object Text.UTF8Encoding($false)).GetString($bytes)
  if ($bom) { $text = $text.Substring(1) }
  $nl = if ($text.Contains("`r`n")) { "`r`n" } else { "`n" }
  return @{ text = $text; bom = $bom; nl = $nl }
}

# Every line kept but the ones named in $pairs, then each `name=value` at the end; written back as it was read.
function Set-Lines([string]$path, [System.Collections.Specialized.OrderedDictionary]$pairs) {
  $file = Read-Text $path
  $kept = @($file.text -split "\r?\n" | Where-Object { $line = $_; -not ($pairs.Keys | Where-Object { $line -match ('^\s*' + $_ + '\s*=') }) })
  while ($kept.Count -gt 0 -and $kept[-1] -eq '') { $kept = @($kept[0..($kept.Count - 2)]) }
  foreach ($name in $pairs.Keys) { $kept += "$name=$($pairs[$name])" }
  [IO.File]::WriteAllText($path, (($kept -join $file.nl) + $file.nl), (New-Object Text.UTF8Encoding($file.bom)))
}

function Has-Line([string]$path, [string]$name) { return [bool]((Read-Text $path).text -split "\r?\n" | Where-Object { $_ -match ('^\s*' + $name + '\s*=\s*\S') }) }

function To-Base64Url([byte[]]$bytes) { return [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_') }

# A big-endian number as exactly 32 bytes (Windows may hand back one byte short when it starts with a zero).
function Pad-32([byte[]]$bytes) {
  if ($bytes.Length -eq 32) { return $bytes }
  if ($bytes.Length -gt 32) { throw 'key part too long' }
  $out = New-Object byte[] 32
  [Array]::Copy($bytes, 0, $out, 32 - $bytes.Length, $bytes.Length)
  return $out
}

Write-Host ''
Write-Host 'DEBASER: the phone pings key' -ForegroundColor Yellow
Write-Host 'This lets the site send pings to your phone (replies, tags, messages, invites) once PING THIS PHONE is on.'
Write-Host ''

foreach ($p in @($EnvFile, $SiteEnv)) {
  if (-not (Test-Path -LiteralPath $p)) { Write-Host "Can't find $p. Nothing was written. Tell the coordinator." -ForegroundColor Red; Close-Window; exit 1 }
}

if ((Has-Line $EnvFile $PRIV) -or (Has-Line $SiteEnv $PRIV)) {
  Write-Host 'There is already a pings key.'
  if (-not (Ask-YesNo 'Make a new one? (phones that turned pings on must turn them on again)' $Replace)) { Write-Host 'Nothing was changed.'; Close-Window; exit 0 }
}

# 1. The pair.
$ec = [Security.Cryptography.ECDsa]::Create([Security.Cryptography.ECCurve+NamedCurves]::nistP256)
$parts = $ec.ExportParameters($true)
$raw = New-Object byte[] 65
$raw[0] = 4
[Array]::Copy((Pad-32 $parts.Q.X), 0, $raw, 1, 32)
[Array]::Copy((Pad-32 $parts.Q.Y), 0, $raw, 33, 32)
$pairs = New-Object System.Collections.Specialized.OrderedDictionary
$pairs[$PUB] = To-Base64Url $raw
$pairs[$PRIV] = To-Base64Url (Pad-32 $parts.D)
[Array]::Clear($parts.D, 0, $parts.D.Length)
$ec.Dispose()

# 2. Both files, each after a copy of it as it was.
$stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmss')
foreach ($p in @($EnvFile, $SiteEnv)) {
  $backup = "$p.before-pings-key-$stamp"
  Copy-Item -LiteralPath $p -Destination $backup
  Set-Lines $p $pairs
  Write-Host "Written into $p (not shown: you never need it). As it was: $backup" -ForegroundColor Green
}
$pairs = $null

[IO.File]::WriteAllText($Done, ('Phone pings key made at ' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd HH:mm:ss') + 'Z (no key is kept in this file).'))

# 3. The rebuild that lets the site read it.
Write-Host ''
Write-Host 'The site reads the key when it rebuilds (a few seconds'' blip when it swaps).'
if (Ask-YesNo 'Rebuild the site now?' $Rebuild) {
  schtasks /Run /TN DebaserUpdate | Out-Host
  Write-Host 'Rebuild started. Done: you can tell the coordinator "pings key done".' -ForegroundColor Green
} else {
  Write-Host 'Done. Not rebuilt: the site picks the key up at the next rebuild (every 5 hours, or RUN-ME-rebuild-site.cmd).' -ForegroundColor Green
}
Write-Host ''
Close-Window
