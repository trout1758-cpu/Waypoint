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

## On an Android tablet

The Waypoint app for Android is the same editor, with touch and pen support. It keeps its own copy of your deck and models on the tablet (so it works offline) and syncs them with this GitHub repository.

**Install it:** get the `Waypoint-android-….apk` file onto the tablet (Claude sends it in the chat after a build; open that chat in the Claude app on the tablet and download it) and open it. Android asks you to allow installs from that app the first time. Installing a newer build later keeps your settings and work, as long as it was signed with the same key (see Building it).

**Set up sync:** in the app, File → **Set up GitHub sync…**. Enter the repository (owner/name), the branch (`main`), and a GitHub access token:

1. On github.com: your picture → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Name it “Waypoint tablet”, pick an expiry, and under **Repository access** choose **Only select repositories** → this repository.
3. Under **Permissions → Repository permissions**, set **Contents** to **Read and write**. Generate it and paste it into the app.

The app fetches the latest deck when it opens, and sends your changes about a minute after you edit, when you switch away from it, or from File → **Sync with GitHub now**. Each send is one commit. On your computer, **Pull** in GitHub Desktop to get the tablet's changes (close Waypoint first), and **commit and Push** your computer's changes so the tablet gets them. If the deck changed on both since the last sync, the app asks which version to keep; the other stays in the repository's history.

By touch: drag to turn the view, two fingers to slide and pinch to zoom; tap to select, double-tap text to type. A keyboard works as on the computer.

**Building it** (needs the Android SDK and Java 21): `npm run build:android`, then `cd android && ./gradlew assembleRelease`. The app is `android/app/build/outputs/apk/release/app-release.apk`. It is signed with a fixed key so every build can update the app already on the tablet. The key is not in the repository: put it at `android/app/waypoint-sideload.jks` with `android/keystore.properties` (storePassword, keyAlias, keyPassword) beside it; both are gitignored.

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
