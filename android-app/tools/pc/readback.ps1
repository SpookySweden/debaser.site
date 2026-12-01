# ANDROID APP (R1201-21): read the built install files back with the build tools, and list every library's licence.
# Read-only, inside G:\debaser-android\ only.
$ErrorActionPreference = 'Continue'
$Root = 'G:\debaser-android'
. (Join-Path $Root 'env.ps1')
$bt = Join-Path $Root 'sdk\build-tools\36.0.0'
$aapt2 = Join-Path $bt 'aapt2.exe'
$signer = Join-Path $bt 'apksigner.bat'
$apks = @(Get-ChildItem (Join-Path $Root 'src\app\build\outputs\apk') -Recurse -Filter '*.apk')

foreach ($a in $apks) {
  Write-Host "=================== $($a.Name)  $($a.Length) bytes"
  Write-Host '--- badging (id, version, SDK levels, permissions, label):'
  & $aapt2 dump badging $a.FullName 2>&1 | Where-Object { $_ -match "^(package|sdkVersion|targetSdkVersion|uses-permission|application-label|application-debuggable|launchable-activity|native-code)" } | ForEach-Object { Write-Host "  $_" }
  Write-Host '--- manifest: components, exported flags, filters, network and backup settings:'
  & $aapt2 dump xmltree --file AndroidManifest.xml $a.FullName 2>&1 | Where-Object { $_ -match "E: (activity|service|receiver|provider|intent-filter|action|data|application)|A: .*(:name|exported|networkSecurityConfig|allowBackup|debuggable|foregroundServiceType|scheme|host|mimeType|usesCleartextTraffic|launchMode)" } | ForEach-Object { Write-Host "  $_" }
  Write-Host '--- signature:'
  & cmd.exe /c "`"$signer`" verify --print-certs `"$($a.FullName)`" 2>&1" | Where-Object { $_ -match 'Signer|DN|SHA-256|SHA-1|DOES NOT VERIFY|ERROR|Verified' } | ForEach-Object { Write-Host "  $_" }
  Write-Host '--- packed files that are not code or Android resources:'
  & tar.exe -tf $a.FullName 2>&1 | Where-Object { $_ -match '^assets/|^res/mipmap|^res/xml' } | ForEach-Object { Write-Host "  $_" }
}

Write-Host '=================== libraries the build fetched (every .pom in gradle-home), with their licences'
$files = Join-Path $Root 'gradle-home\caches\modules-2\files-2.1'
$rows = @()
Get-ChildItem $files -Recurse -Filter '*.pom' -ErrorAction SilentlyContinue | ForEach-Object {
  $rel = $_.FullName.Substring($files.Length + 1).Split('\')
  $coord = "$($rel[0]):$($rel[1]):$($rel[2])"
  $text = Get-Content $_.FullName -Raw
  $names = @([regex]::Matches($text, '<license>\s*<name>([^<]+)</name>') | ForEach-Object { $_.Groups[1].Value.Trim() })
  if ($names.Count -eq 0) {
    $parent = [regex]::Match($text, '<parent>\s*<groupId>([^<]+)</groupId>\s*<artifactId>([^<]+)</artifactId>\s*<version>([^<]+)</version>')
    if ($parent.Success) { $names = @("(from parent $($parent.Groups[1].Value):$($parent.Groups[2].Value):$($parent.Groups[3].Value))") } else { $names = @('NONE STATED') }
  }
  $rows += [pscustomobject]@{ coord = $coord; licence = ($names -join ' + ') }
}
$rows = $rows | Sort-Object coord -Unique
Write-Host "modules: $($rows.Count)"
$rows | ForEach-Object { Write-Host "LIB $($_.coord) | $($_.licence)" }
