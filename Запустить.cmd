@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  start "" "Открыть-мини-банк.html"
  exit /b
)
start "" "http://localhost:4173"
node server.cjs
pause
