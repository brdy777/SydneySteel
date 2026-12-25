@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  python research\paired.py
) else (
  py -3 research\paired.py
)
if errorlevel 1 pause
