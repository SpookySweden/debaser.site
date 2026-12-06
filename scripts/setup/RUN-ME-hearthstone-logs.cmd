<# : RUN-ME-hearthstone-logs.cmd (CARDBOT, SPEC-cardbot.md "The setup step"; scripts/setup/README.md)
@echo off
rem Double-click this once, with Hearthstone closed. Windows asks once for an administrator OK ("Yes").
rem It turns on Hearthstone's match log (Power.log) and moves the game's Logs folder to a plain folder in your home
rem folder that Chrome lets CARDBOT open, leaving a signpost (a junction) where Logs was. Run again, it changes nothing.
rem Everything it does is written below in plain PowerShell, and printed on screen as it happens.
setlocal
title DEBASER_OS: Hearthstone logs for CARDBOT
set "CBS_SELF=%~f0"
set "CBS_USER_LOCAL=%~1"
set "CBS_USER_HOME=%~2"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText($env:CBS_SELF); & ([scriptblock]::Create($s))"
set "CBS_EXIT=%errorlevel%"
if not defined CARDBOT_SETUP_SANDBOX pause
exit /b %CBS_EXIT%
#>

# ---- The PowerShell part (the lines above are for cmd and are a comment here) ----
# What it changes, and nothing else:
#  1. Refuses while Hearthstone is running.
#  2. %LOCALAPPDATA%\Blizzard\Hearthstone\log.config: adds or completes the [Power] section (and the same in every
#     other game-client folder beside it that holds an options.txt or a log.config). Other sections stay as they are.
#  2b. client.config in the game's folder: sets FileSizeLimit.Int=-1 under [Log] (so the game doesn't cut the log at
#     about 10 MB); every other line is written back unchanged.
#  3. Makes %USERPROFILE%\Hearthstone-Logs, moves what is in the game's Logs folder into it, and turns Logs into a
#     junction pointing there.
#  4. Prints the folder to pick in CARDBOT.
# Before its first change to log.config or client.config it keeps a copy beside it (*.before-cardbot).
# Test seam (Temp/check-cardbot-setup.cjs): the CARDBOT_SETUP_* path overrides are honoured ONLY when
# CARDBOT_SETUP_SANDBOX names a folder inside the temp folder; then no administrator OK is asked.

$ErrorActionPreference = 'Stop'

function Say([string]$line) { Write-Host $line }

function Test-Inside([string]$child, [string]$parent) {
  if (-not $child -or -not $parent) { return $false }
  $c = [IO.Path]::GetFullPath($child).TrimEnd('\') + '\'
  $p = [IO.Path]::GetFullPath($parent).TrimEnd('\') + '\'
  return $c.StartsWith($p, [StringComparison]::OrdinalIgnoreCase)
}

# ---- Where things are ----
$sandbox = $null
if ($env:CARDBOT_SETUP_SANDBOX) {
  if ((Test-Inside $env:CARDBOT_SETUP_SANDBOX ([IO.Path]::GetTempPath())) -and (Test-Path -LiteralPath $env:CARDBOT_SETUP_SANDBOX)) {
    $sandbox = [IO.Path]::GetFullPath($env:CARDBOT_SETUP_SANDBOX)
  } else {
    Say 'CARDBOT_SETUP_SANDBOX is not a folder inside the temp folder: ignored.'
  }
}

function Pick-Path([string]$override, [string]$normal) {
  if ($sandbox -and $override -and (Test-Inside $override $sandbox)) { return [IO.Path]::GetFullPath($override) }
  return $normal
}

$localAppData = $env:LOCALAPPDATA
if ($env:CBS_USER_LOCAL) { $localAppData = $env:CBS_USER_LOCAL }
$userHome = $env:USERPROFILE
if ($env:CBS_USER_HOME) { $userHome = $env:CBS_USER_HOME }
$localAppData = Pick-Path $env:CARDBOT_SETUP_LOCALAPPDATA $localAppData
$userHome = Pick-Path $env:CARDBOT_SETUP_HOME $userHome
$processName = 'Hearthstone'
if ($sandbox -and $env:CARDBOT_SETUP_PROCESS) { $processName = $env:CARDBOT_SETUP_PROCESS }

function Find-Install {
  if ($sandbox -and $env:CARDBOT_SETUP_INSTALL) { return (Pick-Path $env:CARDBOT_SETUP_INSTALL $null) }
  $keys = @(
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\Hearthstone',
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Hearthstone'
  )
  foreach ($key in $keys) {
    try {
      $place = (Get-ItemProperty -LiteralPath $key -Name InstallLocation -ErrorAction Stop).InstallLocation
      if ($place -and (Test-Path -LiteralPath (Join-Path $place 'Hearthstone.exe'))) { return $place.TrimEnd('\') }
    } catch { }
  }
  $default = Join-Path ${env:ProgramFiles(x86)} 'Hearthstone'
  if (Test-Path -LiteralPath (Join-Path $default 'Hearthstone.exe')) { return $default }
  return $null
}

function Test-GameRunning { return [bool](Get-Process -Name $processName -ErrorAction SilentlyContinue) }

Say ''
Say 'CARDBOT: Hearthstone logs setup'
Say '-------------------------------'

# ---- 1. Not while the game runs ----
if (Test-GameRunning) {
  Say 'Hearthstone is running: close Hearthstone first, then double-click this again. Nothing was changed.'
  exit 2
}

# ---- The administrator OK (once; the junction and client.config are in the game's folder) ----
if (-not $sandbox) {
  $me = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Say 'Windows will now ask for an administrator OK. A second window then does the rest.'
    try {
      $inner = '""' + $env:CBS_SELF + '" "' + $localAppData + '" "' + $userHome + '""'
      Start-Process -FilePath $env:ComSpec -ArgumentList @('/c', $inner) -Verb RunAs | Out-Null
      Say 'Carry on in the second window. This one can be closed.'
      exit 0
    } catch {
      Say 'No administrator OK was given, so nothing was changed.'
      exit 1
    }
  }
}

# ---- Find everything before changing anything ----
$install = Find-Install
if (-not $install -or -not (Test-Path -LiteralPath $install)) {
  Say "Hearthstone's folder was not found (looked in Windows' list of installed programs and in"
  Say "$(Join-Path ${env:ProgramFiles(x86)} 'Hearthstone')). Nothing was changed."
  exit 1
}
$configHome = Join-Path $localAppData 'Blizzard\Hearthstone'
$logsDir = Join-Path $install 'Logs'
$target = Join-Path $userHome 'Hearthstone-Logs'
Say "Game folder:     $install"
Say "Settings folder: $configHome"
Say "Log folder:      $target"
Say ''

# ---- Merging one section of an .ini-style file, every other line kept ----
function Merge-Section([string[]]$lines, [string]$section, [object[]]$pairs) {
  $out = New-Object System.Collections.Generic.List[string]
  foreach ($l in $lines) { $out.Add($l) }
  $head = -1
  for ($i = 0; $i -lt $out.Count; $i++) {
    if ($out[$i].Trim() -ieq "[$section]") { $head = $i; break }
  }
  if ($head -lt 0) {
    while ($out.Count -gt 0 -and $out[$out.Count - 1].Trim() -eq '') { $out.RemoveAt($out.Count - 1) }
    if ($out.Count -gt 0) { $out.Add('') }
    $out.Add("[$section]")
    $head = $out.Count - 1
  }
  foreach ($pair in $pairs) {
    $key = $pair[0]; $value = $pair[1]
    $end = $out.Count
    for ($j = $head + 1; $j -lt $out.Count; $j++) {
      if ($out[$j].Trim().StartsWith('[')) { $end = $j; break }
    }
    $found = $false
    for ($j = $head + 1; $j -lt $end; $j++) {
      $t = $out[$j]
      $eq = $t.IndexOf('=')
      if ($eq -gt 0 -and $t.Substring(0, $eq).Trim() -ieq $key) { $out[$j] = "$key=$value"; $found = $true; break }
    }
    if (-not $found) {
      $at = $end
      while ($at - 1 -gt $head -and $out[$at - 1].Trim() -eq '') { $at-- }
      $out.Insert($at, "$key=$value")
    }
  }
  return ,$out.ToArray()
}

function Read-Lines([string]$path) {
  if (-not (Test-Path -LiteralPath $path)) { return ,@() }
  $text = [IO.File]::ReadAllText($path)
  if ($text.Length -gt 0 -and $text[0] -eq [char]0xFEFF) { $text = $text.Substring(1) }
  if ($text -eq '') { return ,@() }
  $parts = $text -split "`r`n|`n"
  if ($parts.Count -gt 0 -and $parts[$parts.Count - 1] -eq '') { $parts = $parts[0..($parts.Count - 2)] }
  return ,$parts
}

function Write-Lines([string]$path, [string[]]$lines) {
  $folder = Split-Path -Parent $path
  if (-not (Test-Path -LiteralPath $folder)) { New-Item -ItemType Directory -Path $folder | Out-Null }
  $keep = "$path.before-cardbot"
  if ((Test-Path -LiteralPath $path) -and -not (Test-Path -LiteralPath $keep)) { Copy-Item -LiteralPath $path -Destination $keep }
  [IO.File]::WriteAllText($path, (($lines -join "`r`n") + "`r`n"), (New-Object Text.UTF8Encoding($false)))
}

function Same([string[]]$a, [string[]]$b) {
  if ($a.Count -ne $b.Count) { return $false }
  for ($i = 0; $i -lt $a.Count; $i++) { if ($a[$i] -cne $b[$i]) { return $false } }
  return $true
}

# ---- 2. log.config ([Power]) in the main settings folder and every other client folder beside it ----
$power = @(
  @('LogLevel', '1'), @('FilePrinting', 'true'), @('ConsolePrinting', 'true'), @('ScreenPrinting', 'false'), @('Verbose', 'true')
)
$configFolders = New-Object System.Collections.Generic.List[string]
$configFolders.Add($configHome)
if (Test-Path -LiteralPath $configHome) {
  foreach ($sub in (Get-ChildItem -LiteralPath $configHome -Directory -Force | Sort-Object Name)) {
    if ((Test-Path -LiteralPath (Join-Path $sub.FullName 'options.txt')) -or (Test-Path -LiteralPath (Join-Path $sub.FullName 'log.config'))) {
      $configFolders.Add($sub.FullName)
    }
  }
}
foreach ($folder in $configFolders) {
  $file = Join-Path $folder 'log.config'
  $before = Read-Lines $file
  $after = Merge-Section $before 'Power' $power
  if (Same $before $after) {
    Say "log.config: already set, unchanged ($file)"
  } else {
    Write-Lines $file $after
    $kept = @($before | Where-Object { $after -ccontains $_ }).Count
    Say "log.config: [Power] set, kept $kept other lines ($file)"
  }
}

# ---- 2b. client.config (FileSizeLimit.Int=-1 under [Log]) in the game's folder ----
$clientFile = Join-Path $install 'client.config'
$cBefore = Read-Lines $clientFile
$cAfter = Merge-Section $cBefore 'Log' @(,@('FileSizeLimit.Int', '-1'))
$cKept = @($cBefore | Where-Object { $_.Trim() -ne '' -and -not $_.Trim().StartsWith('[') -and -not ($_ -match '^\s*FileSizeLimit\.Int\s*=') }).Count
if (Same $cBefore $cAfter) {
  Say "client.config: already set, unchanged, kept $cKept other lines"
} else {
  Write-Lines $clientFile $cAfter
  Say "client.config: kept $cKept other lines"
}

# ---- 3. The log folder and the junction ----
if (-not (Test-Path -LiteralPath $target)) {
  New-Item -ItemType Directory -Path $target | Out-Null
  Say "Made $target"
}
$item = $null
if (Test-Path -LiteralPath $logsDir) { $item = Get-Item -LiteralPath $logsDir -Force }
if ($item -and $item.LinkType -eq 'Junction') {
  $points = @($item.Target)[0]
  if ($points -and ([IO.Path]::GetFullPath($points).TrimEnd('\') -ieq [IO.Path]::GetFullPath($target).TrimEnd('\'))) {
    Say "Logs: already a junction to $target, unchanged"
  } else {
    Say "Logs is already a junction, but to $points. It was left as it is: CARDBOT reads $target."
    exit 1
  }
} else {
  if ($item) {
    $left = 0
    foreach ($child in (Get-ChildItem -LiteralPath $logsDir -Force)) {
      $dest = Join-Path $target $child.Name
      if (Test-Path -LiteralPath $dest) {
        Say "Logs: $($child.Name) is already in $target, so it was left in Logs"
        $left++
      } else {
        Move-Item -LiteralPath $child.FullName -Destination $dest
        Say "Logs: moved $($child.Name)"
      }
    }
    if ($left -gt 0) {
      Say "Logs still holds $left item(s), so it was not turned into a junction. Move or delete them, then run this again."
      exit 1
    }
    Remove-Item -LiteralPath $logsDir -Force
  }
  New-Item -ItemType Junction -Path $logsDir -Target $target | Out-Null
  Say "Logs: now a junction to $target"
}

# ---- 4. What to pick ----
Say ''
Say 'Done. In CARDBOT, press CONNECT LOGS FOLDER and pick this folder:'
Say "    $target"
Say 'Play one game first so the folder has a log in it.'
exit 0
