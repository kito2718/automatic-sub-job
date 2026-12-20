@echo off
chcp 65001 >nul
setlocal
node "%~dp0generate_case_runbook.mjs" %*
if errorlevel 1 goto :ERR
exit /b 0
:ERR
echo.
echo [ERROR] Press any key to close...
pause >nul
exit /b 1
