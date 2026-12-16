@echo off
REM Launch Coronary Education Marketing Calendar & Demo Tool Dashboard
cd /d "%~dp0"
echo Starting dashboard...
start /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:4173"
npm run preview
