@echo off
rem Double-click this (no "Yes" box: it changes nothing in Windows).
rem It makes the site's phone pings key and writes it into .env.local and the live site's settings (site.env), never shown on
rem screen, then asks whether to rebuild the site now (pings-key.ps1 beside this file says exactly what it does).
title DEBASER_OS: the phone pings key
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\DEBASER-SETUP\pings-key.ps1"
