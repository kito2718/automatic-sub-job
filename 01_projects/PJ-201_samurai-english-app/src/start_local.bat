@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo [負け組英語の悪あがき。 / Loser English]
echo ローカルサーバーを起動します: http://localhost:8765
echo 終了するときはこのウィンドウを閉じるか Ctrl+C を押してください。
echo.
start "" "http://localhost:8765"
python -m http.server 8765 --bind 127.0.0.1
