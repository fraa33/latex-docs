@echo off
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
 echo Installa Node.js LTS da https://nodejs.org e riapri questo file.
 pause
 exit /b 1
)
if not exist node_modules call npm ci
start http://127.0.0.1:5173
call npm run dev
pause

