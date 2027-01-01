' Starts the match guard with a hidden window (guest-keep.mjs): the script, then the file its words go to.
q = Chr(34)
CreateObject("WScript.Shell").Run "cmd /c powershell -NoProfile -ExecutionPolicy Bypass -File " & q & WScript.Arguments(0) & q & " >> " & q & WScript.Arguments(1) & q & " 2>&1", 0, False
