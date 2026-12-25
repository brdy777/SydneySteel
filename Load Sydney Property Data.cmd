@echo off
cd /d "%~dp0"
echo Fetching public Sydney dwelling records and CBRM outlines for local comparison.
where py >nul 2>&1
if errorlevel 1 (
  python research\properties.py --download
) else (
  py -3 research\properties.py --download
)
if errorlevel 1 (
  echo Import failed. Check your connection and the source details above.
) else (
  echo Save your reviews and reload the research viewer to see the updated data.
)
pause
