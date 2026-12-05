@echo off
title InkTeeGration local preview
cd /d "%~dp0"

echo Starting InkTeeGration at http://localhost:8123/index.html?v=52
echo Keep this window open while you use the site.
echo Press Ctrl+C to stop the server.
echo.

start "" "http://localhost:8123/index.html?v=52"

where python >nul 2>nul
if errorlevel 1 (
  py -m http.server 8123
) else (
  python -m http.server 8123
)

echo.
echo Server stopped.
pause
