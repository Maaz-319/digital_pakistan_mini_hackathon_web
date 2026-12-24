@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
title CampusOne - email delivery on port 8010
set "DB_PASSWORD="
set "COMPOSE_PROJECT_NAME="
docker version >nul 2>nul || goto failed
echo This uses a separate email database. Your local accounts on port 8000 stay unchanged.
if not exist .env.smtp (
  docker volume inspect campusone-email_mail_records >nul 2>nul
  if not errorlevel 1 goto previous
  powershell.exe -NoProfile -File "%~dp0ConfigureEmail.ps1"
  if errorlevel 1 goto failed
)
docker compose -p campusone-email --env-file .env.smtp -f compose.smtp.yaml up -d --build --wait || goto failed
docker compose -p campusone-email --env-file .env.smtp -f compose.smtp.yaml exec -T app python -m api.check_mail || goto failed
echo Sender connection verified. Use your own address for a registration test.
start "" http://127.0.0.1:8010
pause
exit /b 0
:previous
echo Keep the existing email volume. Restore the matching private .env.smtp file before continuing.
pause
exit /b 1
:failed
echo Check Docker Desktop, sender credentials, network, and the configuration. Keep all private settings and volumes.
pause
exit /b 1
