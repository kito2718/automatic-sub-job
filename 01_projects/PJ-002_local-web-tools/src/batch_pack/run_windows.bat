@echo off
chcp 65001 > nul
setlocal

if "%~1"=="" (
  echo ============================================================
  echo  LocalBox 画像一括変換・リサイズ・EXIF削除ツール
  echo ============================================================
  echo.
  echo  使い方: 変換したい画像フォルダをこの run_windows.bat の上に
  echo          ドラッグ＆ドロップしてください。
  echo.
  pause
  exit /b 1
)

set "TARGET_DIR=%~1"
set "SCRIPT_DIR=%~dp0"

echo [LocalBox] 入力フォルダ: "%TARGET_DIR%"
echo [LocalBox] 設定: WebP / 画質85 / 最大横幅1600px / EXIF完全削除 / サブフォルダ維持
echo.

python "%SCRIPT_DIR%localbox_batch_image.py" "%TARGET_DIR%" --format webp --quality 85 --max-width 1600 --recursive --keep-tree

echo.
if %ERRORLEVEL% NEQ 0 (
  echo [エラー] 実行に失敗しました。Python および Pillow (pip install -r requirements.txt^) を確認してください。
) else (
  echo [完了] 出力フォルダ "%TARGET_DIR%_webp" をご確認ください。
)
pause
