@echo off
title PJ-007 RunBook Server
cd /d "%~dp0"
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
python "%~dp0tools\RunBook_server.py" %*
if errorlevel 1 (
  echo.
  echo [ERROR] RunBook server exited with error code %errorlevel%.
  pause
)
