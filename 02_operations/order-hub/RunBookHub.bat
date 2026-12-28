@echo off
cd /d "%~dp0"
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
if /i "%~1"=="--console" goto run_console
where pythonw >nul 2>&1
if not errorlevel 1 (
  start "" pythonw "%~dp0RunBookHub_server.py" %*
  exit /b 0
)
start "higash ai RunBook Hub" /min cmd /c python "%~dp0RunBookHub_server.py" %*
exit /b 0

:run_console
title higash ai RunBook Hub
python "%~dp0RunBookHub_server.py" %*
if errorlevel 1 (
  echo.
  echo [ERROR] RunBook Hub exited with error code %errorlevel%.
  pause
)
