# Waypoint

A 3D presentation editor. Build scenes (they can sit inside each other), set up stops like slides, and the camera flies between them, with editable text and shapes on top.

## Run it as an app

You need Node.js 20 or newer (the LTS download from https://nodejs.org).

- **Mac:** double-click `Waypoint.command`.
- **Windows:** double-click `Waypoint.bat`.
- **Any system:** `npm start` in this folder.

The first run fetches three.js once (`npm install`), after which Waypoint works without internet. It opens the editor in its own window, using Chrome, Edge, Chromium or Brave if you have one. Closing that window stops Waypoint. Without one of those browsers it opens in your default browser instead, and Waypoint runs until you close the terminal window.

The editor saves as you go into `decks/main.json`. Pictures and models you upload go into `assets/`. Both are plain files in this folder, so back up the folder to keep your work.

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
