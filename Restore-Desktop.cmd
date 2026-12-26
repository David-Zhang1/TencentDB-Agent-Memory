@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul || (echo Install Node.js 26 first. & pause & exit /b 1)
node gateway\restore-desktop.mjs
if errorlevel 1 (echo STOP. See instructions. & pause & exit /b 1)
pause
