@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.16 or newer is required. Install it, then reopen this window.
  pause
  exit /b 1
)
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major>22||(major===22&&minor>=16)?0:1)" >nul 2>nul
if errorlevel 1 (
  echo This server needs Node.js 22.16 or newer.
  pause
  exit /b 1
)
node -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
  echo The installed Node.js does not provide node:sqlite.
  pause
  exit /b 1
)
node "%~dp0network-server.cjs"
pause
