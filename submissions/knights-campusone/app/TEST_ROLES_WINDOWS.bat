@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "COMPOSE_PROJECT_NAME="
set "DB_PASSWORD="
if not exist .env goto missing
echo This creates eight additional local accounts at PUCIT, including a campus administrator.
echo Run once only on your private Mailpit installation. Do not share the printed passwords.
choice /C YN /N /M "Create local role accounts? [Y/N] "
if errorlevel 2 exit /b 0
docker compose exec -T app python -m api.role_check pucit
pause
exit /b 0
:missing
echo Finish the local upgrade or first installation in this folder first.
pause
exit /b 1
