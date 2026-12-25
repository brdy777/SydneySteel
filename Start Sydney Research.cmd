@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  python research\serve.py
) else (
  py -3 research\serve.py
)
if errorlevel 1 pause
