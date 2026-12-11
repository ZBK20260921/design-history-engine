@echo off
chcp 65001 >nul
echo Rebuilding Art Library (catalog.json, ai_profiles, workbench/index.html)...
python "%~dp0scripts\build_art_library.py"
if errorlevel 1 (
  echo.
  echo [FAILED] Build failed. Please make sure Python 3.9+ is in PATH.
  pause
  exit /b 1
)
echo.
echo [SUCCESS] Art Library rebuilt successfully. Open workbench\index.html to use.
pause
