@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo The local Sydney Atlas desktop engine is missing. Please restore the project's node_modules folder.
  pause
  exit /b 1
)
set "ELECTRON_RUN_AS_NODE="
start "Sydney Atlas" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0."
