@echo off
rem Starts Seal Web App at http://localhost:5000. Close this window to stop it.
rem Pass "nobrowser" to skip opening the browser.
title Seal Web App
cd /d "%~dp0"
set "NODE_ENV=production"
set "PORT=5000"
rem Find yt-dlp and Deno even if PATH has not refreshed since they were installed.
for /d %%D in ("%LOCALAPPDATA%\Microsoft\WinGet\Packages\yt-dlp.yt-dlp_*" "%LOCALAPPDATA%\Microsoft\WinGet\Packages\DenoLand.Deno_*") do call set "PATH=%%PATH%%;%%~D"
if /i not "%~1"=="nobrowser" start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep 3; Start-Process 'http://localhost:5000'"
node server\index.js
if /i not "%~1"=="nobrowser" pause
