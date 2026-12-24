@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "COMPOSE_PROJECT_NAME="
set "CAMPUS_RECORDS_VOLUME="
set "CAMPUS_EXISTING_VOLUME="
set "DB_PASSWORD="
set "APP_SECRET="
title CampusOne - resume existing local installation
if not exist .env goto missing
findstr /b /i /x /c:"MAIL_MODE=mailpit" ".env" >nul || goto missing
docker version >nul 2>nul || goto failed
for %%S in (db inbox app) do (
  docker compose ps -a -q %%S | findstr . >nul || goto missing
)
echo Waiting for your existing database and Mailpit...
docker compose up -d --no-recreate --no-build --wait db inbox || goto failed
echo Starting the portal...
docker compose up -d --no-recreate --no-build --no-deps --wait app || goto failed
start "" http://127.0.0.1:8000
exit /b 0
:missing
echo No complete local installation found here. Use the folder you last upgraded.
echo For a fresh extraction read README.md before starting.
pause
exit /b 1
:failed
echo Check Docker Desktop is running. Keep your .env and volume.
echo To diagnose a startup failure run docker compose logs --tail 50 app
pause
exit /b 1
