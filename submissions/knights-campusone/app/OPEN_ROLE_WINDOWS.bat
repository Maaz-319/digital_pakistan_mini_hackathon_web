@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
title CampusOne - local presentation panels
if not exist .env goto missing
set "COMPOSE_PROJECT_NAME="
set "DB_PASSWORD="
docker compose exec -T app python -c "from api import main; assert main.MODE=='mailpit' and main.ORIGIN=='http://127.0.0.1:8000'; db=main.connect(); assert db.execute('SELECT services FROM campus_data WHERE id=1').fetchone()['services'].get('presentation_listeners')" >nul 2>nul
if errorlevel 1 goto missing
set "BROWSER="
if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER goto browser
:menu
echo.
echo 1 Student       2 Administrator    3 Facilities    4 Cafe manager
echo 5 Organizer     6 Applicant        7 Senior        8 Alumni
echo 9 Peer          T Teacher          Q Quit menu
echo Each opens a separate local browser profile. Sign out when finished.
choice /C 123456789TQ /N /M "Choose a panel: "
if errorlevel 11 exit /b 0
if errorlevel 10 (set "PANEL=teacher") else if errorlevel 9 (set "PANEL=peer") else if errorlevel 8 (set "PANEL=alumni") else if errorlevel 7 (set "PANEL=senior") else if errorlevel 6 (set "PANEL=applicant") else if errorlevel 5 (set "PANEL=organizer") else if errorlevel 4 (set "PANEL=cafe") else if errorlevel 3 (set "PANEL=facilities") else if errorlevel 2 (set "PANEL=admin") else if errorlevel 1 (set "PANEL=student") else exit /b 1
start "" "%BROWSER%" --user-data-dir="%LOCALAPPDATA%\CampusOne\Presentation\%PANEL%" --no-first-run --no-default-browser-check --new-window "http://127.0.0.1:8000/?panel=%PANEL%"
goto menu
:browser
echo Edge or Chrome was not found. Open http://127.0.0.1:8000 in separate browser profiles.
pause
exit /b 1
:missing
echo Start the upgraded portal and run PRESENTATION_WINDOWS.bat in this folder first.
pause
exit /b 1
