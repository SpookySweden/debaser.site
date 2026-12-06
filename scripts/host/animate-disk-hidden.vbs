' Run every 5 minutes by the scheduled task "DebaserAnimateDisk": animate-disk.cjs with no window (PIXEL push 5).
' It writes I:'s free space into public.animate_disk; G:\DEBASER-HOST\logs\animate-disk.log says what it did.
Set shell = CreateObject("WScript.Shell")
shell.Run """C:\Program Files\nodejs\node.exe"" ""G:\DEBASER-HOST\animate-disk.cjs""", 0, False
