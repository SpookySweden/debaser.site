# LUKE'S LIST: one window with every thing only Luke can do, most blocking first, each one click away. Started by
# RUN-ME-LUKE-LIST.cmd. (coordinator-1205, 2026-12-05; Luke: "get a big list of stuff together that only i can do, and make it
# as one clikc as possible")
#
# The list itself is luke-list-items.json beside this file: a lane adds or changes its own item there (the fields are described in
# that folder's README, scripts/setup/README.md in the repository). This window only reads it.
#  - Nothing runs until you press its button. The window never deletes anything and never reads a secret, a key or a topic file.
#  - An item ticks itself when its done-file appears (the RUN-ME writes it). An item with no done-file has an "I DID THIS" button:
#    it writes done\<id>.txt with the time, nothing else.
#  - An item whose RUN-ME is not there yet shows a grey "NOT READY YET": it becomes a button by itself when the file lands.
#  - "Open" items open a file in Notepad or a folder in Explorer for you; the window itself never reads them.
param(
  [string]$Dir = 'C:\DEBASER-SETUP',
  [string]$ItemsFile = '',
  # For the check that tests this script: print the list's states as JSON / do one action without the window / draw a picture.
  [switch]$Dump,
  [string]$Tick,
  [string]$Save,
  [string]$Value,
  [string]$Snapshot
)
$ErrorActionPreference = 'Stop'
if (-not $ItemsFile) { $ItemsFile = Join-Path $Dir 'luke-list-items.json' }
if (-not (Test-Path -LiteralPath $ItemsFile)) { Write-Host "Can't find the list: $ItemsFile" -ForegroundColor Red; exit 1 }
$parsed = ConvertFrom-Json (Get-Content -LiteralPath $ItemsFile -Raw -Encoding UTF8)
# (a list read in one go would arrive as ONE object in this PowerShell: send it through a pipe to get its items)
$items = @($parsed | ForEach-Object { $_ })
$ticks = Join-Path $Dir 'done'

function Has($item, [string]$name) { return ($item.PSObject.Properties.Name -contains $name) -and $item.$name }
function Where-It($item, [string]$name) { return (Join-Path $Dir ([string]$item.$name)) }

function Get-State($item) {
  if ((Has $item 'kind') -and $item.kind -eq 'info') { return 'info' }
  if ((Has $item 'kind') -and $item.kind -eq 'cancelled') { return 'cancelled' }
  if ((Has $item 'done') -and (Test-Path -LiteralPath (Where-It $item 'done'))) { return 'done' }
  if (Test-Path -LiteralPath (Join-Path $ticks ($item.id + '.txt'))) { return 'done' }
  if ((Has $item 'ask') -and (Test-Path -LiteralPath (Join-Path $Dir ([string]$item.ask.file)))) { return 'done' }
  foreach ($action in 'run', 'open', 'folder') {
    if ((Has $item $action) -and -not (Test-Path -LiteralPath (Where-It $item $action))) { return 'notready' }
  }
  return 'ready'
}

# The order Luke reads: still to do (in the list's own order), then optional, then "not one click", then done.
function Get-Ordered {
  $rank = @{ todo = 0; optional = 1; info = 2; done = 3; cancelled = 4 }
  $rows = @()
  $n = 0
  foreach ($item in $items) {
    $state = Get-State $item
    $group = if ($state -eq 'done') { 'done' } elseif ($state -eq 'info') { 'info' } elseif ($state -eq 'cancelled') { 'cancelled' } elseif ((Has $item 'kind') -and $item.kind -eq 'optional') { 'optional' } else { 'todo' }
    $rows += [pscustomobject]@{ item = $item; state = $state; key = ($rank[$group] * 1000 + $n) }
    $n++
  }
  return @($rows | Sort-Object key)
}

function Find-Item([string]$id) { return ($items | Where-Object { $_.id -eq $id } | Select-Object -First 1) }

function Do-Tick([string]$id) {
  $item = Find-Item $id
  if (-not $item -or ((Has $item 'kind') -and ($item.kind -eq 'info' -or $item.kind -eq 'cancelled')) -or (Has $item 'done')) { return $false }
  New-Item -ItemType Directory -Force -Path $ticks | Out-Null
  [IO.File]::WriteAllText((Join-Path $ticks ($item.id + '.txt')), ('Ticked by hand at ' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd HH:mm:ss') + 'Z.'))
  return $true
}

function Do-Save([string]$id, [string]$text) {
  $item = Find-Item $id
  if (-not $item -or -not (Has $item 'ask')) { return $false }
  $clean = ([string]$text).Trim()
  if ($clean -notmatch [string]$item.ask.pattern) { return $false }
  [IO.File]::WriteAllText((Join-Path $Dir ([string]$item.ask.file)), ($clean + "`r`n"))
  return $true
}

if ($Dump) {
  $out = @(Get-Ordered | ForEach-Object { [pscustomobject]@{ id = $_.item.id; state = $_.state } })
  ConvertTo-Json -InputObject $out -Compress
  exit 0
}
if ($Tick) { if (Do-Tick $Tick) { exit 0 } else { Write-Host 'That is not an item you can tick.'; exit 1 } }
if ($Save) { if (Do-Save $Save $Value) { exit 0 } else { Write-Host 'That does not fit, so nothing was saved.'; exit 1 } }

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$ink = [Drawing.Color]::FromArgb(30, 30, 30)
$grey = [Drawing.Color]::FromArgb(120, 120, 120)
$green = [Drawing.Color]::FromArgb(30, 130, 60)
$fontText = New-Object Drawing.Font('Segoe UI', 10)
$fontSmall = New-Object Drawing.Font('Segoe UI', 9)
$fontBold = New-Object Drawing.Font('Segoe UI Semibold', 11)
$fontHead = New-Object Drawing.Font('Segoe UI Semibold', 16)

$form = New-Object Windows.Forms.Form
$form.Text = 'DEBASER: things only you can do'
$form.StartPosition = 'CenterScreen'
$form.ClientSize = New-Object Drawing.Size(900, 720)
$form.BackColor = [Drawing.Color]::White
$form.Font = $fontText

$head = New-Object Windows.Forms.Label
$head.Font = $fontHead; $head.AutoSize = $false; $head.Location = New-Object Drawing.Point(20, 12); $head.Size = New-Object Drawing.Size(860, 32); $head.ForeColor = $ink
$sub = New-Object Windows.Forms.Label
$sub.Font = $fontSmall; $sub.ForeColor = $grey; $sub.AutoSize = $false; $sub.Location = New-Object Drawing.Point(22, 46); $sub.Size = New-Object Drawing.Size(860, 22)
$sub.Text = 'Press a button and it does the rest. Ticks appear by themselves. Nothing runs until you press it, and nothing is deleted.'
$list = New-Object Windows.Forms.FlowLayoutPanel
$list.Location = New-Object Drawing.Point(10, 76); $list.Size = New-Object Drawing.Size(880, 634)
$list.FlowDirection = 'TopDown'; $list.WrapContents = $false; $list.AutoScroll = $true
$list.Anchor = 'Top,Bottom,Left,Right'
$form.Controls.AddRange(@($head, $sub, $list))

function New-Label([string]$text, $font, $color, [int]$width) {
  $l = New-Object Windows.Forms.Label
  $l.Text = $text; $l.Font = $font; $l.ForeColor = $color; $l.AutoSize = $true
  $l.MaximumSize = New-Object Drawing.Size($width, 0); $l.Margin = New-Object Windows.Forms.Padding(0, 0, 0, 3)
  return $l
}
function New-Button([string]$text, [bool]$enabled, $click) {
  $b = New-Object Windows.Forms.Button
  $b.Text = $text; $b.Size = New-Object Drawing.Size(190, 34); $b.Enabled = $enabled; $b.FlatStyle = 'System'
  if ($enabled) { $b.Add_Click($click) }
  return $b
}

function Build-Rows {
  $rows = Get-Ordered
  $left = @($rows | Where-Object { $_.state -ne 'done' -and $_.state -ne 'info' -and $_.state -ne 'cancelled' -and -not ((Has $_.item 'kind') -and $_.item.kind -eq 'optional') }).Count
  $head.Text = if ($left -eq 0) { 'Everything on the list is done.' } elseif ($left -eq 1) { '1 thing left that only you can do' } else { "$left things left that only you can do" }
  $list.SuspendLayout()
  $list.Controls.Clear()
  foreach ($row in $rows) {
    $item = $row.item; $state = $row.state
    $table = New-Object Windows.Forms.TableLayoutPanel
    $table.ColumnCount = 3; $table.RowCount = 1; $table.AutoSize = $true; $table.Width = 840
    $table.Margin = New-Object Windows.Forms.Padding(0, 0, 0, 10); $table.Padding = New-Object Windows.Forms.Padding(8)
    $table.BackColor = if ($state -eq 'done') { [Drawing.Color]::FromArgb(244, 249, 245) } else { [Drawing.Color]::FromArgb(247, 247, 249) }
    [void]$table.ColumnStyles.Add((New-Object Windows.Forms.ColumnStyle('Absolute', 36)))
    [void]$table.ColumnStyles.Add((New-Object Windows.Forms.ColumnStyle('Absolute', 590)))
    [void]$table.ColumnStyles.Add((New-Object Windows.Forms.ColumnStyle('Absolute', 200)))

    $mark = if ($state -eq 'done') { [string][char]0x2714 } elseif ($state -eq 'info') { [string][char]0x2022 } elseif ($state -eq 'cancelled') { [string][char]0x2716 } else { [string][char]0x25CB }
    $markLabel = New-Label $mark $fontBold ($(if ($state -eq 'done') { $green } else { $grey })) 30
    $table.Controls.Add($markLabel, 0, 0)

    $text = New-Object Windows.Forms.FlowLayoutPanel
    $text.FlowDirection = 'TopDown'; $text.WrapContents = $false; $text.AutoSize = $true; $text.Margin = New-Object Windows.Forms.Padding(0)
    $titleColor = if ($state -eq 'done' -or $state -eq 'notready' -or $state -eq 'cancelled') { $grey } else { $ink }
    $titleText = $item.title + $(if ($state -eq 'done') { '  (done)' } else { '' })
    $text.Controls.Add((New-Label $titleText $fontBold $titleColor 580))
    $text.Controls.Add((New-Label (($(if ($state -eq 'cancelled') { '' } else { 'Unblocks: ' })) + $item.unblocks) $fontSmall $grey 580))
    if ($state -ne 'done' -and $state -ne 'cancelled') { $text.Controls.Add((New-Label ('You will see: ' + $item.youllSee) $fontSmall $grey 580)) }
    $text.Controls.Add((New-Label ('From: ' + $item.lane) $fontSmall ([Drawing.Color]::FromArgb(160, 160, 160)) 580))
    $table.Controls.Add($text, 1, 0)

    $actions = New-Object Windows.Forms.FlowLayoutPanel
    $actions.FlowDirection = 'TopDown'; $actions.WrapContents = $false; $actions.AutoSize = $true; $actions.Margin = New-Object Windows.Forms.Padding(0)
    if ($state -eq 'notready') {
      $actions.Controls.Add((New-Button 'NOT READY YET' $false $null))
    } elseif ($state -eq 'ready') {
      $capturedItem = $item
      if (Has $item 'run') {
        $actions.Controls.Add((New-Button 'DO THIS' $true ({ Start-Process -FilePath (Where-It $capturedItem 'run') }.GetNewClosure())))
      } elseif (Has $item 'open') {
        $actions.Controls.Add((New-Button 'OPEN THE FILE' $true ({ Start-Process -FilePath 'notepad.exe' -ArgumentList ('"' + (Where-It $capturedItem 'open') + '"') }.GetNewClosure())))
      } elseif (Has $item 'folder') {
        $actions.Controls.Add((New-Button 'OPEN THE FOLDER' $true ({ Start-Process -FilePath 'explorer.exe' -ArgumentList ('"' + (Where-It $capturedItem 'folder') + '"') }.GetNewClosure())))
      }
      if (Has $item 'ask') {
        $box = New-Object Windows.Forms.TextBox
        $box.Width = 190; $box.Font = $fontSmall
        $hint = New-Label ([string]$item.ask.label) $fontSmall $grey 190
        $actions.Controls.Add($hint)
        $actions.Controls.Add($box)
        $capturedBox = $box
        $actions.Controls.Add((New-Button 'SAVE' $true ({
          if (Do-Save $capturedItem.id $capturedBox.Text) { Build-Rows }
          else { [void][Windows.Forms.MessageBox]::Show('That does not look right, so nothing was saved. It should match: ' + $capturedItem.ask.label, 'DEBASER') }
        }.GetNewClosure())))
      } elseif (-not (Has $item 'done')) {
        $actions.Controls.Add((New-Button 'I DID THIS' $true ({ if (Do-Tick $capturedItem.id) { Build-Rows } }.GetNewClosure())))
      }
    }
    $table.Controls.Add($actions, 2, 0)
    $list.Controls.Add($table)
  }
  $list.ResumeLayout()
  $script:signature = ($rows | ForEach-Object { $_.item.id + ':' + $_.state }) -join ','
}

Build-Rows

if ($Snapshot) {
  $form.StartPosition = 'Manual'; $form.Location = New-Object Drawing.Point(-3000, 0)
  $list.AutoScroll = $false
  $form.ClientSize = New-Object Drawing.Size(900, 1500)
  $list.Size = New-Object Drawing.Size(880, 1410)
  $form.Show(); [Windows.Forms.Application]::DoEvents()
  $bitmap = New-Object Drawing.Bitmap($form.ClientSize.Width, $form.ClientSize.Height)
  $form.DrawToBitmap($bitmap, (New-Object Drawing.Rectangle(0, 0, $form.ClientSize.Width, $form.ClientSize.Height)))
  $bitmap.Save($Snapshot, [Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose(); $form.Close()
  exit 0
}

$timer = New-Object Windows.Forms.Timer
$timer.Interval = 3000
$timer.Add_Tick({
  $now = (Get-Ordered | ForEach-Object { $_.item.id + ':' + $_.state }) -join ','
  if ($now -ne $script:signature) { Build-Rows }
})
$timer.Start()
[void]$form.ShowDialog()
$timer.Stop()
