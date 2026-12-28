@echo off
chcp 65001 >nul
setlocal

if "%~1"=="" (
  echo Usage:
  echo   %~nx0 "^<case_dir^>" [--zip-path path\to\delivery.zip]
  echo.
  echo Examples:
  echo   %~nx0 "D:\temp\20261228-tanaka-lp"
  echo   %~nx0 "D:\temp\20261228-cc-01-lp" --zip-path "D:\temp\20261228-cc-01-lp-delivery.zip"
  exit /b 1
)

set "CASE_DIR=%~1"
shift
set "CHANNEL=pf"
if /I "%~1"=="pf" (
  set "CHANNEL=pf"
  shift
) else if /I "%~1"=="direct" (
  set "CHANNEL=direct"
  shift
)

python "%~dp0verify_and_capture_lp.py" --case-dir "%CASE_DIR%" --channel %CHANNEL% %1 %2 %3 %4 %5 %6 %7 %8 %9
if errorlevel 1 goto :ERR
exit /b 0

:ERR
echo.
echo [ERROR] Verification failed. Check qa_output\qa_report.json
pause >nul
exit /b 1
