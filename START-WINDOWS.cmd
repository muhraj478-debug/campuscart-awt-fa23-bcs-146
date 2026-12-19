@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 LTS from https://nodejs.org first.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run setup
if errorlevel 1 goto failed
echo Opening CampusCart. The first run may download MongoDB.
echo Wait for API and Web ready messages, then open http://localhost:3100
call npm run dev
goto end
:failed
echo Setup could not finish. Read the error above and docs/TROUBLESHOOTING.md.
pause
:end
endlocal
