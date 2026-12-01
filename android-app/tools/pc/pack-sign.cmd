@echo off
rem STAGE-1 item 8 (Luke's yes, 2026-12-01): pack the checked Java kit and apksigner for the copy to C:\debaser-sign
rem on SERVER, with every file's sha256 listed first. Runs on the gaming PC, in G:\debaser-android, through pc-step.
cd /d G:\debaser-android || exit /b 1
powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File tools\hash-tree.ps1 -Root jdk\jdk-17.0.21.1+2 -Out tmp\jdk.list || exit /b 1
powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File tools\hash-tree.ps1 -Root sdk\build-tools\36.0.0 -Out tmp\apksigner.list -Only apksigner.bat,lib\apksigner.jar,NOTICE.txt,source.properties || exit /b 1
tar -C jdk\jdk-17.0.21.1+2 -cf tmp\jdk.tar . || exit /b 1
tar -C sdk\build-tools\36.0.0 -cf tmp\apksigner.tar apksigner.bat lib/apksigner.jar NOTICE.txt source.properties || exit /b 1
dir tmp
