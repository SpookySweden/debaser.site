' Runs omega-tables-daily.cjs beside it with no window, and waits for it (so the task shows whether it still runs).
here = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
WScript.Quit CreateObject("WScript.Shell").Run("""C:\Program Files\nodejs\node.exe"" """ & here & "\omega-tables-daily.cjs""", 0, True)
