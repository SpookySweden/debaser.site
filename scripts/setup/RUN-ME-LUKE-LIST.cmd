@echo off
rem Double-click this (no "Yes" box: it changes nothing). It opens ONE window listing everything only you can do, most blocking
rem first, each with a button. Nothing runs until you press a button (luke-list.ps1 beside this file says exactly what it does).
start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "C:\DEBASER-SETUP\luke-list.ps1"
