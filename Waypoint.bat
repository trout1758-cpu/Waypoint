@echo off
rem Double-click to open Waypoint (Windows).
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Waypoint needs Node.js 20 or newer. Get the LTS version from https://nodejs.org, then try again.
  pause
  exit /b 1
)
if not exist node_modules\three (
  echo First run: getting three.js, one time...
  call npm install --omit=dev --no-audit --no-fund
  if errorlevel 1 ( pause & exit /b 1 )
)
node tools\app.mjs
if errorlevel 1 pause
