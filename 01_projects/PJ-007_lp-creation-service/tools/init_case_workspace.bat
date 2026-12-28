@echo off
chcp 65001 >nul
setlocal

if "%~1"=="" (
  echo Usage:
  echo   %~nx0 "^<target_dir^>" [--site-name "Name"] [--palette-id P071] [--bilingual]
  echo.
  echo Examples:
  echo   %~nx0 "D:\temp\20261228-tanaka-lp"
  echo   %~nx0 "D:\temp\20261228-cc-01-lp" --palette-id P011
  exit /b 1
)

python "%~dp0init_case_workspace.py" %*
if errorlevel 1 goto :ERR
exit /b 0

:ERR
echo.
echo [ERROR] Press any key to close...
pause >nul
exit /b 1
