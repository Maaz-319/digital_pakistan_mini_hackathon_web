@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "COMPOSE_PROJECT_NAME="
set "CAMPUS_RECORDS_VOLUME="
set "CAMPUS_EXISTING_VOLUME="
set "DB_PASSWORD="
set "APP_SECRET="
title CampusOne Step 10 development
if not exist ".env" goto setup
findstr /b /i /x /c:"MAIL_MODE=mailpit" ".env" >nul || goto setup
docker version >nul 2>&1 || goto missing
docker compose -f compose.yaml -f compose.dev.yaml config -q || goto setup
docker compose -f compose.yaml -f compose.dev.yaml up -d --build --wait
if errorlevel 1 goto failure
echo Development is ready. Save files in app or api to see changes.
echo Use http://127.0.0.1:3000 for live frontend updates. Mailpit uses port 8025.
echo Use START_WINDOWS.bat to switch back to the compiled interface.
start "" http://127.0.0.1:3000
pause
exit /b 0
:setup
echo First run UPGRADE_WINDOWS.bat for an existing Step 9 install or START_WINDOWS.bat for a new Mailpit install.
goto finish
:missing
echo Start Docker Desktop first.
goto finish
:failure
echo Check the output above. Keep the existing database volume and .env.
docker compose -f compose.yaml -f compose.dev.yaml logs --tail 35 web app
:finish
pause
exit /b 1
