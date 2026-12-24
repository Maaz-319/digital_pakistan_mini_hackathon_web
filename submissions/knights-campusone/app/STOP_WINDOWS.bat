@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "COMPOSE_PROJECT_NAME="
set "CAMPUS_RECORDS_VOLUME="
set "CAMPUS_EXISTING_VOLUME="
set "DB_PASSWORD="
set "APP_SECRET="
if not exist .env exit /b 1
docker compose -f compose.yaml -f compose.dev.yaml stop
pause
