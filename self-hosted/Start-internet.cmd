@echo off
cd /d "%~dp0"
where cloudflared >nul 2>nul
if errorlevel 1 (
  echo cloudflared is not installed or is not on PATH.
  echo Install it using Cloudflare's official guide, then reopen this window.
  pause
  exit /b 1
)
echo The temporary link is public to anyone who receives it. Use fictional data only.
cloudflared tunnel --url http://127.0.0.1:4180
pause
