@echo off
setlocal
cd /d "%~dp0"
title Sahi Daam
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo First start: installing. This needs internet and can take a few minutes.
  call npm install
  if errorlevel 1 goto failed
)
if not exist dist\index.html (
  echo Building the app...
  call npm run build
  if errorlevel 1 goto failed
)
echo.
echo   Keep this window open while you use the app. Close it to stop.
echo.
if "%~1"=="--no-browser" (node server/index.ts) else (node server/index.ts --open)
echo.
pause
exit /b 0
:failed
echo.
echo Something went wrong above. Check the internet connection and try again.
pause
exit /b 1
