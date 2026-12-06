# Waypoint

A 3D presentation editor. Build scenes (they can sit inside each other), set up stops like slides, and the camera flies between them, with editable text and shapes on top.

## Run it as an app

Waypoint is a desktop app (built with Electron). You need Node.js 20 or newer (the LTS download from https://nodejs.org).

**The first time**, double-click the launcher in this folder:

- **Windows:** `Waypoint.bat`. It gets what Waypoint needs (a minute or two, once), then opens it. It also adds **Waypoint** to the Start menu and puts a shortcut on the desktop, so from then on you open it like any other app and can pin it to the taskbar.
- **Mac:** `Waypoint.command`. Use it each time (or keep it in the Dock).
- **Any system:** `npm install`, then `npm start`.

Closing the window quits Waypoint. Once set up it works without internet.

The editor saves as you go into `decks/main.json`. Pictures and models you upload go into `assets/`. Both are plain files in this folder, so back up the folder (or commit and push them with GitHub Desktop) to keep your work.

**After updating** (Pull in GitHub Desktop), close and reopen Waypoint. If the update changed what Waypoint needs, double-click the launcher once instead and it installs that first.

In the app: F12 opens the developer tools, Ctrl+R (Cmd+R on a Mac) reloads.

If Electron won't run, `npm run browser-app` opens the same editor in a Chrome or Edge app window instead.

## Working on the code

```
npm install
npm run dev
```

Then open http://localhost:5173/#edit for the editor. Use http://localhost:5173/ for the preview only. It rebuilds and reloads when `src/` changes.

## Checks

```
npm run test:install   # once: downloads the test browser
npm test               # builds, runs the browser checks, screenshots in test/out/
```

If the browser download is blocked, point the checks at any installed Chrome or Chromium: `CHROME=/path/to/chrome npm test`.

See `CLAUDE.md` for how the code is organised, the deck format and the design decisions so far.
