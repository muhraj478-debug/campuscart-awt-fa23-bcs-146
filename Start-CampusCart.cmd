@echo off
setlocal
title CampusCart - keep this window open
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
set "NODE_ENV="
set "NEXT_TELEMETRY_DISABLED=1"
set "API_INTERNAL_URL=http://127.0.0.1:4100"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Open-CampusCart.ps1" -OnlyIfReady
if not errorlevel 1 exit /b 0
start "" powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0Open-CampusCart.ps1"
echo CampusCart is starting. Your browser will open at http://localhost:3100
echo Keep this window open while using the app. Press Ctrl+C to stop it.
call "C:\Program Files\nodejs\npm.cmd" run start:windows
if errorlevel 1 (
  echo CampusCart stopped with an error. See the details above.
  pause
)
endlocal