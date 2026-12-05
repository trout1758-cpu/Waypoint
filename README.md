# Waypoint

A 3D presentation editor. Build scenes (they can sit inside each other), set up stops like slides, and the camera flies between them, with editable text and shapes on top.

## Run it

You need Node.js 20 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5173/#edit for the editor. Use http://localhost:5173/ for the preview only.

The editor saves as you go into `decks/main.json`. Pictures and models you upload go into `assets/`. Both are plain files, so they are easy to back up and track in git.

## Checks

```
npm run test:install   # once: downloads the test browser
npm test               # builds, runs the browser checks, screenshots in test/out/
```

If the browser download is blocked, point the checks at any installed Chrome or Chromium: `CHROME=/path/to/chrome npm test`.

See `CLAUDE.md` for how the code is organised, the deck format and the design decisions so far.
