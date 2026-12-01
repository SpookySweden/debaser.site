# Lists every file under a folder as "<sha256>  <size>  <path relative to the folder>", sorted, one per line.
# Run on both ends of a copy and compare the two lists (STAGE-1 item 8: the signing tools copied to SERVER).
#   powershell -NoProfile -File hash-tree.ps1 -Root <folder> -Out <list.txt> [-Only a,b\c]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$Out, [string[]]$Only)
$ErrorActionPreference = 'Stop'
$base = (Resolve-Path -LiteralPath $Root).Path.TrimEnd('\')
# Started with -File, a comma list arrives as one string: split it here.
if ($Only) { $Only = @($Only | ForEach-Object { $_ -split ',' } | Where-Object { $_ }) }
$files = if ($Only) { $Only | ForEach-Object { Get-Item -LiteralPath (Join-Path $base $_) } }
         else { Get-ChildItem -LiteralPath $base -Recurse -File -Force }
$rows = foreach ($f in $files) {
  [pscustomobject]@{ Rel = $f.FullName.Substring($base.Length + 1).Replace('\', '/'); File = $f }
}
$sorted = $rows | Sort-Object Rel -CaseSensitive | ForEach-Object {
  '{0}  {1}  {2}' -f (Get-FileHash -LiteralPath $_.File.FullName -Algorithm SHA256).Hash.ToLower(), $_.File.Length, $_.Rel
}
[IO.File]::WriteAllLines($Out, [string[]]$sorted)
'{0} files, {1:N1} MB' -f $sorted.Count, (($files | Measure-Object Length -Sum).Sum / 1MB)
