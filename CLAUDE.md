# Waypoint — notes for Claude

Waypoint is a 3D presentation **editor**. A deck is a set of three.js **scenes** (which can nest inside each other) and an ordered list of **stops** (like slides). In the presentation the camera flies from stop to stop; each stop also has a 2D layer of text, shapes, lines and pictures drawn over the 3D view.

The owner uses this app to **build** decks, not to present from it. The goal (not built yet) is to **export** a finished deck as one self-contained HTML file that holds only the scenes, objects and assets the deck uses, “baked” like a video render. The editor's **Preview** shows what that export will look like.

## Commands

- `npm install`, then `npm run test:install` once to get Playwright's Chromium.
  - **In a Claude Code cloud session** that download is blocked, but a Chromium is already installed. Run the checks with it:
    `CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npm test` (if the folder name changed, `ls /opt/pw-browsers`).
- `npm start` (or double-click `Waypoint.bat` / `Waypoint.command`): the **desktop app**, an Electron shell (`app/main.mjs`, pinned `electron` devDependency). It imports `tools/serve.mjs`, calls `listen(5173)` (any free port if taken) and shows `/#edit` in a window; closing it quits. On Windows it writes a Start-menu shortcut (and a desktop one, once) that runs `electron.exe "<repo>"` with `app/icon.ico`. The app runs from the repo, so decks and assets stay in `decks/` and `assets/`. The local server serves three.js from `node_modules/three`, so it works offline. `npm run browser-app` (`tools/app.mjs`) is the no-Electron fallback (Chrome/Edge `--app` window).
  - Electron downloads its binary on first run (`node node_modules/electron/install.js`); that works in a cloud session. To try it here: `xvfb-run -a npx electron . --no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --remote-debugging-port=9333`, then connect Playwright with `chromium.connectOverCDP`.
- **Android app** (tablet): `npm run build:android` (= `node build.mjs android` → `dist-android/`, then `cap sync android`), then `cd android && ./gradlew assembleRelease` → `android/app/build/outputs/apk/release/app-release.apk`. Capacitor 8 (pinned); `android/` is the Capacitor project (committed). Release builds are signed with `android/app/waypoint-sideload.jks` + `android/keystore.properties` when present (both gitignored, never commit them; the same key must sign every build or the tablet refuses the update); `versionCode` is minutes since 2026, so each build is newer. The owner installs it by downloading `Waypoint-android-<date>.apk`, which Claude sends in the chat (SendUserFile); sessions may not create GitHub releases.
  - **In a cloud session** use the personal environment **Waypoint** (it allows `dl.google.com`). Install the SDK: commandlinetools from `https://dl.google.com/android/repository/commandlinetools-linux-9862592_latest.zip` into `/root/android-sdk/cmdline-tools/latest`, accept licenses, `sdkmanager "platforms;android-36" "build-tools;36.0.0" "platform-tools"`, write `android/local.properties` with `sdk.dir=/root/android-sdk`. Maven Central (`repo.maven.apache.org`, `repo1.maven.org`) answers 429 here: add a Gradle init script in `~/.gradle/init.d/` that swaps those URLs for `https://maven-central.storage-download.googleapis.com/maven2/`. GitHub Actions can't be configured or watched from a session, and releases can't be created, so build here and send the APK to the owner in the chat.
- `npm run dev`: builds, serves on http://localhost:5173, rebuilds when `src/` or `public/` changes, and reloads the page. Open `/#edit` for the editor and `/` for the preview.
- `npm run build`: writes `dist/` (gitignored).
- `npm test`: builds, then runs the browser checks in `test/` (headless Chromium, software WebGL). **Look at the screenshots in `test/out/`.** For this project they are the real test. Use `npm test -- st2 v1` to run only some checks, and set `CHROME=/path/to/chrome` to use a system Chrome. A full run takes about 8 minutes; a check fails when it exits badly, logs a page error, or prints `error: …` (use `check()` from `lib.mjs`).

## Layout

| Path | What |
|---|---|
| `src/engine.js` | `Waypoint.start(deck, kit)`: layout of scenes, camera rig, flights/transitions between stops, scene states and per-stop tweaks, overlay, theme, stats. Exposes `api` (also `window.deck`). |
| `src/objects.js` | Object types (basic shapes, text, sign, arrow, callout, bar/line/donut charts, counting number, molecule, picture, model file): `build()`, and `animate()` per frame (states, tweaks, entrances/exits). |
| `src/presets.js` | The hook for ready-made scene content (`Presets`, empty for now). The old examples (earth, city, lab, mice, fox, SN2…) were removed on purpose: scenes are built from objects and the owner's own model files. A deck naming a missing preset still loads. |
| `src/kit.js`, `src/models.js` | Low-poly building blocks and model loading (glTF/OBJ/STL/FBX/PLY, draco). |
| `src/overlay.js` | The 2D layer: items positioned in % of the view, sized in `cqh`; text styles; morphing between stops when item ids match. |
| `src/present.js` | Preview-only extras: the Stops grid (G / four-squares button), jump by number, narration, hotspot note cards. |
| `src/editor.js` | The editor UI (panels, selection, 3D gizmo, undo, saving). Plain DOM via the `h()` helper; CSS lives in the template string at the top. |
| `src/editor2d.js` | On-screen editing of the 2D layer (select, drag, resize, rotate, type, styles). Concatenated after editor.js into `dist/editor.js`. |
| `src/boot.js` | Inlined into `index.html`: loads the deck (saved copy → browser copy → `deck.json`), starts the engine, offers the editor. |
| `src/index.html` | Page shell + CSS. three.js comes from the jsDelivr CDN through an importmap. **The importmap must stay before any modulepreload.** |
| `app/` | The Electron desktop app: `main.mjs`, `icon.png`, `icon.ico`. `Waypoint.bat` / `Waypoint.command` install on first run and start it; `tools/app.mjs` is the browser-window fallback. |
| `src/android.js` | Only in the Android build (inlined into `dist-android/index.html` before boot): stands in for `window.claude` with files on the tablet (Capacitor Filesystem, `files/waypoint/` mirrors the repo: `decks/main.json`, `assets/<id>`, `assets/index.json`, plus `sync.json` and `github.json`), and syncs them with GitHub through the git data API (pull on open; push 45 s after a change, on going to the background, or File → Sync; one commit per push; asks when both sides changed the deck). Adds its File-menu group through `window.waypointHost` (`menu()`, `attach({modal})`), which the editor reads. Tests run it with `window.WAYPOINT_FAKE_FS` and a mocked api.github.com (`test/android.mjs`). |
| `android/` | The Capacitor Android project. `MainActivity.java` serves `/_blob/<id>` from the tablet's `files/waypoint/assets/`. Icons and splash come from `tools/make-icons.py`. |
| `tools/serve.mjs` | Local dev server. It stands in for the artifact services the page uses inside Claude (`window.claude.use('db' / 'assets' / 'user')`). |
| `decks/main.json` | The deck the editor opens and autosaves (through the dev server). Diffable; editing it by hand reloads the page. |
| `decks/demo.json` | The example deck (16 stops, built only from shapes and charts), generated by `tools/make-deck.mjs` (`npm run make-demo`). It becomes `dist/deck.json` and backs File → “Replace it with the example”. The checks rely on its scene ids (`shapes` > `inside` > `core`, `growth`, `split`, `steps`) and stop order. |
| `assets/` | Pictures, models and sounds uploaded in the editor (`/_blob/<id>`), plus `index.json` with their types. |
| `public/` | Static files copied into `dist/` (draco decoder). |
| `test/` | `lib.mjs` (harness, `check()`; `dist: 'dist-android/'` opens the Android page), `run.mjs` (runner, the `ALL` list; `npm test` builds both), the checks, `fixtures/` (a small .obj for the upload check). `walk.mjs` also takes arguments to screenshot every stop at any size. |

## Deck model (JSON)

```
{ version, name, title, intro, spacing, overview{azimuth,elevation,zoom}, theme{mode,font,accent,background,grid,route},
  textStyles[{id,name,font,size,bold,italic,color,upper,spacing,line,glow…}], assets[{id,name,size,kind}],
  scenes[{ id, label, preset?, options?, radius, parent?, place{x,z,yaw} | place{position,rotation,scale} (when nested), plinth?,
           states?[{name}],
           objects[{ id, type, name, position, rotation(deg), scale, …type fields, spin?, bob?, link?, hideInside?,
                     appear?{style}, exit?, states?{ [k]: { hidden?, position?, rotation?, scale? } } }] }],
  stops[{ scene | overview:true, name?, state?, camera{focus,azimuth,elevation,zoom}, motion?{type,…}, transition?{type,…},
          overlay[items], tweaks?{ [objId]: { hidden?, style?, position?, rotation?, scale? } }, spotlight?[], mood?, offset?,
          chapter?, skip?, audio? }] }
```

- **States are templates.** State 0 is each object's own numbers. `o.states[k]` stores only what differs in state k. A stop picks `state`. The object glides between state looks as `rec.s` tweens from `sa` to `sb`.
- **Tweaks belong to one stop.** `st.tweaks[id]` overrides visibility, entrance style or transform at that stop only. Transforms are absolute, and the node glides to them over the flight (`node.userData.tw`).
- **Visibility comes from `visFor(i, scene, id)`.** It uses the latest stop of that scene at or before i (else the first one), then that stop's state plus tweak. In scene-editing mode (`cueAll`), objects hidden in the shown state are ghosted, not removed.
- **Old decks are migrated on load** by `migrate()` in engine.js: captions become text items, `appear/until` and carry-forward `cues` become states and tweaks, and `keys` become states. Keep `migrate` idempotent. Template content added in the editor runs through `api.migrate(deck)`.
- **2D items:** `{id, type: text|rect|ellipse|line|arrow|image, x,y,w,h (% of view), rot, …}`. Matching ids on consecutive stops morph.

## How the owner wants it (decisions so far)

- **Stop = slide.** The right panel for a stop is everything about that slide: what's on screen, the camera and its motion, the scene state, which objects show or move at that stop, and how you get there. Selecting a transition in the left list edits that transition. Scenes have their own panel for objects and states.
- **The editor view keeps the window's aspect ratio**, scaled to fit between the panels. Don't letterbox or force 16:9.
- **No modes and no extra toolbars.** Don't scatter buttons. Group them where they belong, in the right panel's sections or the small tool row. The left and right panels each fold.
- **Text uses user-editable styles** (Title, Heading, Body, Label to start). Single items can override a style.
- **Preview shows only the presentation.** Top right has exactly three buttons: Stops, Edit, Fullscreen. No title or readout text, no hints, no shortcut nudges, no presenter tools. Stats appear in Preview only when File → “Show stats while previewing” is on. Presenting features (remote, recording, live follow, blackout) belong in the exported file later, not here.
- **Removed on purpose; don't bring these back:** speaker notes, autoplay, laser pointer, drawing on screen, handout, outline import, the ready-made example scenes (earth, city, lab, mice, fox, SN2 reaction, etc.) and figure objects (scientist, mouse, mannequin).
- **Objects to keep:** the basic shapes (fillers), labels and signs, arrows and callouts, the charts, pictures and model files. The owner mainly adds their own 3D geometry.
- **The tablet (Android) app syncs through GitHub**, not Google Drive, with a fine-grained token the owner pastes in. The computer side stays plain files plus GitHub Desktop.
- **Touch and pen must work in the editor:** two fingers slide/pinch the view, handles are larger on touch screens, double-tap starts typing, and anything reachable only by keyboard or mouse drag also needs a button (e.g. Move earlier/later for stops).
- **Use plain words in the UI** (“Shown at this stop”, “Back to where the state puts it”) and avoid jargon. Calling it a “deck” is fine.

## Working conventions

- **No build tooling beyond `build.mjs`** (Electron is only the desktop shell; there is no packaging step). Modules are concatenated, so names are shared across `src/*.js` within a bundle. Watch for clashes (e.g. the editor's `const CSS`; use `window.CSS.escape`).
- **After UI changes, run the relevant checks and look at the screenshots** before calling the work done. Write a new check in `test/` for new behaviour and add it to `ALL` in `test/run.mjs`.
- **Inside Claude, the published artifact** (a claude.ai artifact) loads from `dist/` with real `window.claude` services and a 256 KB limit on the saved deck. The local server has no limit. A new artifact must declare the capabilities `user`, `db` (rule: path `deck`, read `view`, write `admin`), `assets` and `downloads`; without `user` the Edit button never appears.

## Next up

1. **Export:** one HTML file that inlines the engine, only the presets, objects and assets the deck uses, the deck JSON and fonts. Presenting features would live there.
