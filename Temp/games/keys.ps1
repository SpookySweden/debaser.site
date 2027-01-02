# Real key presses and clicks, sent by Windows itself (no browser protocol), one command a line on the standard input.
#   click X Y | tap VK | down VK | up VK | shot FILE | front | idle | names TEXT | press NAME | quit
Add-Type -AssemblyName System.Drawing, System.Windows.Forms, UIAutomationClient, UIAutomationTypes
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class W {
  [StructLayout(LayoutKind.Sequential)] public struct LII { public uint size; public uint time; }
  [StructLayout(LayoutKind.Sequential)] public struct R { public int l, t, r, b; }
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags, int x, int y, uint data, UIntPtr extra);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern uint MapVirtualKey(uint code, uint type);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LII i);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  public static uint Idle() { var i = new LII(); i.size = (uint)Marshal.SizeOf(i); GetLastInputInfo(ref i); return (uint)Environment.TickCount - i.time; }
  public static void Key(int vk, bool up) { keybd_event((byte)vk, (byte)MapVirtualKey((uint)vk, 0), up ? 2u : 0u, UIntPtr.Zero); }
}
'@
[void][W]::SetProcessDPIAware()
function Get-Front {
  $h = [W]::GetForegroundWindow(); $s = New-Object Text.StringBuilder 300; [void][W]::GetWindowText($h, $s, 300)
  $r = New-Object W+R; [void][W]::GetWindowRect($h, [ref]$r); $p = 0; [void][W]::GetWindowThreadProcessId($h, [ref]$p)
  $name = ''; try { $name = (Get-Process -Id $p).ProcessName } catch {}
  "$name|$($r.l),$($r.t),$($r.r),$($r.b)|$s"
}
function Find-Named([string]$text) {
  $root = [System.Windows.Automation.AutomationElement]::FromHandle([W]::GetForegroundWindow())
  $all = $root.FindAll('Descendants', [System.Windows.Automation.Condition]::TrueCondition)
  foreach ($e in $all) { try { if ($e.Current.Name -like "*$text*") { $e } } catch {} }
}
[Console]::Out.WriteLine('ready'); [Console]::Out.Flush()
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $a = $line.Split(' ', 2); $rest = if ($a.Length -gt 1) { $a[1] } else { '' }; $say = 'ok'
  try {
    switch ($a[0]) {
      'click' { $x, $y = $rest.Split(' '); [void][W]::SetCursorPos([int]$x, [int]$y); Start-Sleep -Milliseconds 60; [W]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 40; [W]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero) }
      'move' { $x, $y = $rest.Split(' '); [void][W]::SetCursorPos([int]$x, [int]$y); [W]::mouse_event(1, 1, 0, 0, [UIntPtr]::Zero) }
      'tap' { [W]::Key([int]$rest, $false); Start-Sleep -Milliseconds 60; [W]::Key([int]$rest, $true) }
      'down' { [W]::Key([int]$rest, $false) }
      'up' { [W]::Key([int]$rest, $true) }
      'shot' { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $m = New-Object Drawing.Bitmap $b.Width, $b.Height; $g = [Drawing.Graphics]::FromImage($m); $g.CopyFromScreen($b.Location, [Drawing.Point]::Empty, $b.Size); $m.Save($rest); $g.Dispose(); $m.Dispose(); $say = "$($b.Width)x$($b.Height)" }
      'front' { $say = Get-Front }
      'idle' { $say = [string][W]::Idle() }
      'names' { $say = (@(Find-Named $rest | ForEach-Object { $_.Current.ControlType.ProgrammaticName.Replace('ControlType.', '') + ':' + $_.Current.Name }) -join ' ; ') }
      'press' { $hit = @(Find-Named $rest | Where-Object { $_.Current.Name -eq $rest -and $_.Current.ControlType.ProgrammaticName -eq 'ControlType.Button' }); if ($hit.Count -eq 0) { $say = 'none' } else { $p = $null; if ($hit[0].TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$p)) { $p.Invoke(); $say = 'pressed' } else { $say = 'cannot' } } }
      'quit' { [Console]::Out.WriteLine('bye'); exit 0 }
      default { $say = 'what?' }
    }
  } catch { $say = 'ERROR ' + $_.Exception.Message.Replace("`n", ' ') }
  [Console]::Out.WriteLine($say); [Console]::Out.Flush()
}
