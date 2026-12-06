@echo off
rem Double-click to open Waypoint (Windows). After the first start, use the Waypoint shortcut in the Start menu or on the desktop.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Waypoint needs Node.js 20 or newer. Get the LTS version from https://nodejs.org, then try again.
  pause
  exit /b 1
)
rem First run, or an update changed what Waypoint needs: install.
node -e "const f=require('fs'),L='node_modules/.package-lock.json';process.exit(f.existsSync(L)&&f.statSync('package.json').mtimeMs<=f.statSync(L).mtimeMs?1:0)"
if not errorlevel 1 (
  echo Getting what Waypoint needs - first time only, a minute or two...
  call npm install --no-audit --no-fund
  if errorlevel 1 ( pause & exit /b 1 )
  node -e "const f=require('fs');f.utimesSync('node_modules/.package-lock.json',new Date(),new Date())"
)
if not exist node_modules\electron\path.txt (
  echo Downloading Electron - first time only...
  node node_modules\electron\install.js
  if errorlevel 1 ( pause & exit /b 1 )
)
start "" "node_modules\electron\dist\electron.exe" .
