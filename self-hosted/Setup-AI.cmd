@echo off
where ollama >nul 2>nul
if errorlevel 1 (
  winget install --id Ollama.Ollama -e
)
set "OLLAMA=ollama"
if exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" set "OLLAMA=%LOCALAPPDATA%\Programs\Ollama\ollama.exe"
"%OLLAMA%" pull qwen2.5:1.5b
if errorlevel 1 echo Start Ollama on this PC and run this file again.
pause
