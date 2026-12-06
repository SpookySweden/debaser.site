@echo off
rem Double-click this on SERVER (no "Yes" box: it needs no administrator).
rem It sets up LEAGUEBOT BUILDS' daily refresh (SPEC-leaguebot-builds.md, push 3b). leaguebot-builds-daily.cjs beside this
rem file says exactly what the daily run does.
title DEBASER_OS: LEAGUEBOT BUILDS daily refresh
echo.
echo  LEAGUEBOT BUILDS - DAILY REFRESH
echo  ================================
echo.
echo  This will do two things, and nothing else:
echo.
echo   1. Copy leaguebot-builds-daily.cjs from this folder to
echo      G:\DEBASER-HOST\leaguebot-builds-daily.cjs
echo.
echo   2. Add a Windows scheduled task called DebaserLeaguebotBuilds that runs it
echo      every day at 05:30, as you, only while you are signed in.
echo.
echo  Each day it reads the public U.GG and Riot files for the current patch, picks up
echo  any finished tagging batch, and rebuilds the tags FIND A BUILD shows.
echo  It never sends anything to Claude and spends no money.
echo  Its log: G:\DEBASER-HOST\logs\leaguebot-builds-DATE.log (the last 14 are kept).
echo.
echo  Close this window now to do nothing, or
pause
echo.
if not exist "%~dp0leaguebot-builds-daily.cjs" (
  echo  STOPPED: leaguebot-builds-daily.cjs is not beside this file. Nothing was changed.
  echo.
  pause
  exit /b 1
)
copy /y "%~dp0leaguebot-builds-daily.cjs" "G:\DEBASER-HOST\leaguebot-builds-daily.cjs" >nul
if errorlevel 1 (
  echo  STOPPED: the copy to G:\DEBASER-HOST failed. Nothing else was changed.
  echo.
  pause
  exit /b 1
)
echo  1. Copied.
schtasks /create /tn DebaserLeaguebotBuilds /tr "\"C:\Program Files\nodejs\node.exe\" \"G:\DEBASER-HOST\leaguebot-builds-daily.cjs\"" /sc daily /st 05:30 /it /f >nul
if errorlevel 1 (
  echo  STOPPED: Windows refused the task. The copy in G:\DEBASER-HOST is harmless on its own.
  echo.
  pause
  exit /b 1
)
echo  2. Task DebaserLeaguebotBuilds added: every day at 05:30.
echo.
echo  DONE. To remove it again, paste this into a command window:
echo.
echo      schtasks /delete /tn DebaserLeaguebotBuilds /f
echo.
pause
