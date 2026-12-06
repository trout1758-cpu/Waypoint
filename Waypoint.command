#!/bin/bash
# Double-click to open Waypoint (Mac). Also works from a Linux terminal: ./Waypoint.command
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Waypoint needs Node.js 20 or newer. Get the LTS version from https://nodejs.org, then try again."
  read -r -p "Press Enter to close." _; exit 1
fi
# First run, or an update changed what Waypoint needs: install (Electron is fetched on first start).
if node -e "const f=require('fs'),L='node_modules/.package-lock.json';process.exit(f.existsSync(L)&&f.statSync('package.json').mtimeMs<=f.statSync(L).mtimeMs?1:0)" ; then
  echo "Getting what Waypoint needs (first time only, a minute or two)…"
  npm install --no-audit --no-fund || { read -r -p "Install failed. Press Enter to close." _; exit 1; }
  node -e "const f=require('fs');f.utimesSync('node_modules/.package-lock.json',new Date(),new Date())"
fi
if [ ! -f node_modules/electron/path.txt ]; then
  echo "Downloading Electron (first time only)…"
  node node_modules/electron/install.js || { read -r -p "Download failed. Press Enter to close." _; exit 1; }
fi
nohup node_modules/.bin/electron . >/dev/null 2>&1 &
echo "Waypoint is starting. You can close this window."
