@echo off
rem Double-click this (no "Yes" box: it changes nothing in Windows).
rem It opens Cloudflare in your browser and asks you to paste the Account ID and an API token into its own window; they go into
rem .env.local and nowhere else, never shown on screen (cloudflare-token.ps1 beside this file says exactly what it does).
title DEBASER_OS: the Cloudflare key
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\DEBASER-SETUP\cloudflare-token.ps1"
