#!/bin/bash
# Double-click to open Waypoint (Mac). Also works from a Linux terminal: ./Waypoint.command
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Waypoint needs Node.js 20 or newer. Get the LTS version from https://nodejs.org, then try again."
  read -r -p "Press Enter to close." _; exit 1
fi
if [ ! -d node_modules/three ]; then
  echo "First run: getting three.js (one time)…"
  npm install --omit=dev --no-audit --no-fund || { read -r -p "Install failed. Press Enter to close." _; exit 1; }
fi
node tools/app.mjs || read -r -p "Waypoint stopped with an error. Press Enter to close." _
