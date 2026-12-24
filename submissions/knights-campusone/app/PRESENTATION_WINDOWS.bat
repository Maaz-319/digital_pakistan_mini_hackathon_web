@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "COMPOSE_PROJECT_NAME="
set "DB_PASSWORD="
if not exist .env goto missing
echo Add a presentation set to the local PUCIT portal. Existing sample logins are reused.
echo This adds fictional records and notifications to the shared local campus once.
echo This includes eight role accounts, a peer and a teacher. One account is an administrator.
echo Keep passwords private. Close this window before sharing your screen.
choice /C YN /N /M "Set up presentation data? [Y/N] "
if not "%errorlevel%"=="1" exit /b 0
docker compose exec -T app python -m api.presentation
if errorlevel 1 goto failed
echo Use OPEN_ROLE_WINDOWS.bat next.
pause
exit /b 0
:failed
echo Review the message above. Existing accounts and records have been kept.
pause
exit /b 1
:missing
echo Finish the local upgrade or first installation in this folder first.
pause
exit /b 1
