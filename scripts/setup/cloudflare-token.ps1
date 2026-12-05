# Puts Luke's Cloudflare Workers AI token into G:\debaser.site\.env.local, so the free model pool can ask OpenAI's open model (gpt-oss)
# and a DeepSeek model for second opinions. Started by RUN-ME-cloudflare-token.cmd. (R1204-27; Luke, 2026-12-05: "later today, get a big
# list of stuff together that only i can do, and make it as one clikc as possible")
#
# What it does, and nothing else:
#  1. opens Cloudflare's dashboard in your normal browser (a plain "start"; nothing is pressed for you);
#  2. asks you to paste two things into THIS window: the Account ID, then the API token. What you paste is never shown on screen;
#  3. copies .env.local to a backup beside it first (.env.local.bak-cloudflare-<date>);
#  4. writes CLOUDFLARE_ACCOUNT_ID=... and CLOUDFLARE_AI_TOKEN=... (an older pair of those two lines is replaced; every other
#     byte of the file stays exactly as it was) and checks the file afterwards, putting the backup back if anything is off;
#  5. empties the clipboard;
#  6. asks Cloudflare once, from this window, whether it accepts the token for Workers AI (a free read of its model list: no model
#     is asked, nothing is spent). The token goes to Cloudflare's own address and nowhere else;
#  7. writes C:\DEBASER-SETUP\cloudflare-done.txt with the time ONLY (never a value), which is how the sessions see it is done.
# The values are never printed, logged, sent anywhere else or written to any other file. No session ever sees them.
param(
  [string]$EnvFile = 'C:\DRIVES\G\debaser.site\.env.local',
  [string]$DoneFile = 'C:\DEBASER-SETUP\cloudflare-done.txt',
  [string]$ApiBase = 'https://api.cloudflare.com',
  [switch]$NoBrowser,
  [switch]$NoCheck,
  [switch]$NoPause,
  # For the check that tests this script only: stand-in values, so no prompt appears. Luke never uses these.
  [string]$FakeAccountId,
  [string]$FakeToken
)
$ErrorActionPreference = 'Stop'
$page = 'https://dash.cloudflare.com/?to=/:account/ai/workers-ai'
# The token goes to Cloudflare's own address, or to a stand-in on this machine for the check that tests this script: nowhere else.
$loopback = $ApiBase -match '^http://(127\.0\.0\.1|localhost)(:\d+)?$'
if ($ApiBase -ne 'https://api.cloudflare.com' -and -not $loopback) { Write-Host 'The address to check against is not Cloudflare''s own: nothing was done.' -ForegroundColor Red; exit 1 }
# Stand-in values (no prompt) only work against that stand-in or with no check at all, so a typed command line can never send them anywhere.
if (($FakeAccountId -or $FakeToken) -and -not ($loopback -or $NoCheck)) { Write-Host 'Stand-in values are for the script check only: nothing was done.' -ForegroundColor Red; exit 1 }

function Read-Hidden([string]$prompt) {
  $secure = Read-Host -Prompt $prompt -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)).Trim() }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
function Stop-Here([string]$message, [int]$code) {
  Write-Host ''
  Write-Host $message -ForegroundColor Red
  if (-not $NoPause) { Read-Host 'Press Enter to close this window' | Out-Null }
  exit $code
}

Write-Host ''
Write-Host 'DEBASER: the Cloudflare key for the free ChatGPT-style and DeepSeek helpers' -ForegroundColor Yellow
Write-Host ''
if (-not (Test-Path -LiteralPath $EnvFile)) { Stop-Here "Can't find $EnvFile. Nothing was written. Tell the coordinator." 1 }

if (-not $FakeAccountId) {
  Write-Host 'Your browser is opening Cloudflare. Then:'
  Write-Host '  1. Log in if it asks. In the left menu press "AI", then "Workers AI".'
  Write-Host '  2. Press "Use REST API". Near the top it shows your Account ID (32 letters and numbers): copy it.'
  Write-Host '  3. Press "Create a Workers AI API Token", then "Create API Token" on the page that opens, and copy the token'
  Write-Host '     (Cloudflare shows it only once).'
  Write-Host ''
  if (-not $NoBrowser) { Start-Process $page }
}

for ($try = 1; $try -le 3; $try++) {
  if ($FakeAccountId) { $accountId = $FakeAccountId; $token = $FakeToken }
  else {
    Write-Host 'Copy the Account ID, then right-click in this window (or Ctrl+V) and press Enter.'
    Write-Host 'Nothing shows as you paste: that is on purpose.'
    $accountId = Read-Hidden 'Account ID'
    Write-Host 'Now copy the token, paste it here the same way, and press Enter.'
    $token = Read-Hidden 'API token'
  }
  $accountOk = $accountId -match '^[0-9a-fA-F]{32}$'
  $tokenOk = ($token.Length -ge 30) -and ($token.Length -le 200) -and ($token -match '^[A-Za-z0-9_\-\.]+$')
  if ($accountOk -and $tokenOk) { break }
  Write-Host ''
  if (-not $accountOk) { Write-Host 'That Account ID does not look right: it is exactly 32 letters and numbers.' -ForegroundColor Red }
  if (-not $tokenOk) { Write-Host 'That token does not look right: one long string, no spaces.' -ForegroundColor Red }
  if ($try -eq 3 -or $FakeAccountId) { Stop-Here 'Nothing was written. Close this window and double-click RUN-ME-cloudflare-token.cmd again.' 1 }
  Write-Host 'Try once more.'
  Write-Host ''
}

# Back up first, then write only the two lines.
$stamp = (Get-Date).ToString('yyyyMMdd-HHmmss')
$backup = "$EnvFile.bak-cloudflare-$stamp"
Copy-Item -LiteralPath $EnvFile -Destination $backup
$utf8 = New-Object Text.UTF8Encoding($false)
$original = [IO.File]::ReadAllBytes($EnvFile)
$text = $utf8.GetString($original)
$nl = if ($text.Contains("`r`n")) { "`r`n" } else { "`n" }
$pair = '(?m)^[ \t]*CLOUDFLARE_(ACCOUNT_ID|AI_TOKEN)[ \t]*=[^\r\n]*(\r?\n|$)'
$rest = [regex]::Replace($text, $pair, '')
if ($rest.Length -gt 0 -and -not $rest.EndsWith("`n")) { $rest += $nl }
$new = $rest + "CLOUDFLARE_ACCOUNT_ID=$accountId" + $nl + "CLOUDFLARE_AI_TOKEN=$token" + $nl
$partial = "$EnvFile.cloudflare-new"
[IO.File]::WriteAllBytes($partial, $utf8.GetBytes($new))
# Check the new file before it replaces the old one: the same other lines, and exactly one of each of ours.
$check = $utf8.GetString([IO.File]::ReadAllBytes($partial))
$checkedRest = [regex]::Replace($check, $pair, '')
$count = [regex]::Matches($check, '(?m)^CLOUDFLARE_(ACCOUNT_ID|AI_TOKEN)=').Count
$good = ($count -eq 2) -and ($checkedRest -eq $rest) -and $check.Contains("CLOUDFLARE_ACCOUNT_ID=$accountId") -and $check.Contains("CLOUDFLARE_AI_TOKEN=$token")
if (-not $good) {
  Remove-Item -LiteralPath $partial -Force
  Stop-Here "The new file did not check out, so .env.local was not changed (your backup is $backup). Tell the coordinator." 1
}
Move-Item -LiteralPath $partial -Destination $EnvFile -Force

try { Set-Clipboard -Value ' ' } catch { }

# One free look at whether Cloudflare accepts it (a read of the model list: no model is asked, nothing is spent).
$verdict = 'not checked'
$rejected = $false
if (-not $NoCheck) {
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $reply = Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -Uri "$ApiBase/client/v4/accounts/$accountId/ai/models/search?per_page=1" -Headers @{ Authorization = "Bearer $token" }
    if ($reply.StatusCode -eq 200) { $verdict = 'Cloudflare accepted the token for Workers AI' }
  } catch {
    $code = 0
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    if ($code -eq 401 -or $code -eq 403) { $verdict = "Cloudflare did not accept the token (answer $code)"; $rejected = $true }
    else { $verdict = 'not checked (Cloudflare could not be reached just now)' }
  }
}
$accountId = $null; $token = $null; $new = $null; $check = $null; $text = $null

Write-Host ''
if ($rejected) {
  Write-Host 'The key is saved, but Cloudflare did not accept it.' -ForegroundColor Yellow
  Write-Host 'Most likely the token was copied wrong, or it was made without the Workers AI permission.'
  Write-Host 'Make a new one from the "Create a Workers AI API Token" button and run this again (it replaces the old one).'
  Write-Host 'Not marked done.'
  if (-not $NoPause) { Read-Host 'Press Enter to close this window' | Out-Null }
  exit 2
}
[IO.File]::WriteAllText($DoneFile, ('Cloudflare key written into .env.local at ' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd HH:mm:ss') + 'Z; ' + $verdict + ' (no value is kept in this file).'))
Write-Host "Done. The key is in .env.local ($verdict), and the clipboard is emptied." -ForegroundColor Green
Write-Host 'The sessions see that it is done by themselves; you do not need to tell anyone.'
Write-Host 'Never paste the token into a chat. If it ever leaks, delete it in Cloudflare (My Profile, API Tokens) and run this again.'
Write-Host ''
if (-not $NoPause) { Read-Host 'Press Enter to close this window' | Out-Null }
