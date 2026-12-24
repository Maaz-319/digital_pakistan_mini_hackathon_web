@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "COMPOSE_PROJECT_NAME="
set "CAMPUS_RECORDS_VOLUME="
set "CAMPUS_EXISTING_VOLUME="
set "DB_PASSWORD="
set "APP_SECRET="
cd /d "%~dp0"
title CampusOne with PostgreSQL
docker version >nul 2>nul
if errorlevel 1 (
  echo Start Docker Desktop first.
  pause
  exit /b 1
)
if not exist .env (
  docker volume inspect campusone_records >nul 2>nul
  if not errorlevel 1 goto upgrade
  powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $rng=[Security.Cryptography.RandomNumberGenerator]::Create(); function NewCampusKey { $b=New-Object byte[] 32; $rng.GetBytes($b); return [BitConverter]::ToString($b).Replace('-','') }; $lines=@(Get-Content -LiteralPath '.env.example'); $lines+=('APP_SECRET='+(NewCampusKey)); $lines+=('DB_PASSWORD='+(NewCampusKey)); Set-Content -Path '.env' -Value $lines -Encoding ASCII"
  if errorlevel 1 goto failure
)
findstr /b /i /x /c:"MAIL_MODE=mailpit" ".env" >nul || goto failure
docker compose build app || goto failure
docker compose -f compose.yaml -f compose.dev.yaml stop web || goto failure
docker compose up -d --wait
if errorlevel 1 goto failure
echo CampusOne is ready at http://127.0.0.1:8000
echo Local test inbox at http://127.0.0.1:8025
start "" http://127.0.0.1:8000
echo Run docker compose stop from this folder to stop the services.
pause
exit /b 0
:failure
echo Startup failed. Run docker compose logs --tail 60 app db to check the error.
pause
exit /b 1

:upgrade
echo An existing CampusOne database was detected. No new password was generated.
echo Run UPGRADE_WINDOWS.bat from this folder and choose the earlier CampusOne folder.
pause
exit /b 1
