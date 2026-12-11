# Exporter — one HTML file to present from

**Date:** 2026-12-10 · **Status:** approach A chosen by the owner ("A … go ahead and do it"); the calls below marked
*my call* are the builder's and can be overruled.

## Why

The owner presents the NK talk on Monday (2026-12-14) **from the exported file**, on a school computer that may be
slow, possibly offline, opened like a PowerPoint. The export must be one HTML file: no folder of models beside it,
nothing fetched from the internet, quick to open, smooth to step through.

## What was decided (with the owner)

- **Approach A, "baked 3D":** the export is still real-time 3D, drawn by the same engine as Preview, but carries only
  what the deck uses, with the models compressed. Not pre-rendered pictures or video: measured on this deck, pictures
  would be bigger, not smaller (one 1 MB model ≈ five full-screen photos; the deck as video ≈ 40–150 MB), locked to one
  screen shape, and Back would be a cut.
- **No still-picture safety net** for now (the owner's call).
- **Option C (play a heavy stop as video)** only if testing shows a stop is too slow. Not built now.

## The deck today (measured)

- 42 files used, 16.4 MB: 31 models (25 GLB, 8.2 MB; 6 text glTF with embedded data, 7.0 MB) and 11 PNG pictures
  (1.3 MB). The other ~65 MB in `assets/` is not used and never ships.
- The heaviest stops draw 1.3–1.7 million triangles (the shadow pass counts each mesh twice).
- three.js 0.160.0 comes from a CDN and the fonts (Bricolage Grotesque, IBM Plex Mono) from Google Fonts: neither is
  there offline.

## Goals

1. One `.html` file, everything inside: engine, three.js and the add-ons it needs, the deck, its models and pictures,
   the fonts. Opens from a folder or USB stick (`file://`), with no network.
2. Looks like Preview: same engine, same stops, same 2D layer, same motion. Differences only from compression.
3. Small: target under 12 MB for the NK deck (a dense PowerPoint's range).
4. Smooth on a slow machine: measured per stop on software rendering (slower than any real graphics chip).
5. Exporting takes seconds to a minute, from the app (File → Export presentation) or `npm run export`.

## Non-goals (now)

- Presenter tools (remote, recording, live follow, blackout), a still-picture fallback, video stops, per-stop
  automatic simplification. Each can come later; the measurements decide whether simplification is needed.

## Anti-goals

- An export that needs the internet, a server, or files beside it.
- An export that looks different from Preview without the owner choosing it.
- Silently dropping something: a model the export can't carry is a clear error at export time, not a hole on Monday.

## How it works

1. **Collect.** Read the deck; keep only assets it references (`/_blob/<id>`).
2. **Compress models** (*my call: gltf-transform + meshoptimizer, devDependencies*): read each GLB / text glTF; weld,
   dedup, quantize, then meshopt compression (`EXT_meshopt_compression`); write GLB. Materials, colours and
   transmission are kept. The runtime decoder is three.js's own `meshopt_decoder` (~20 KB), which `models.js`
   already supports. OBJ / STL / FBX / PLY files pass through unchanged with their three.js loader included.
   Draco files: refused with a clear message (none in this deck).
3. **Pictures** pass through unchanged (1.3 MB; re-encoding saves little).
4. **Fonts** (*my call: @fontsource packages, devDependencies*): the Latin woff2 files of the weights the page uses,
   inlined as `@font-face`. The deck waits for them before drawing 3D labels.
5. **Code:** three.js (`build/three.module.min.js`) and only the add-ons the deck needs (GLTFLoader, the meshopt
   decoder, RoomEnvironment, and a loader per other format present), `waypoint.js`, and an export boot. They are
   wired with an import map so the engine's `import … from 'three'` works unchanged. No editor.
6. **Assets at start-up:** each embedded file becomes a `blob:` URL; every `/_blob/<id>` in the deck is rewritten to
   it before the engine starts, so `models.js` and the 2D layer load them as they do now.
7. **Page:** Preview's page with the Edit button gone: Stops, Fullscreen; arrows, G, F as in Preview.
8. **Output** (*my call*): `exports/<deck name>.html` (folder gitignored). `npm run export [-- --deck <file>]`, and
   in the editor File → "Export presentation", which asks the app's local server to run the same exporter and says
   where the file went.

## Checks (what "done" proves)

- `test/export.mjs`: the demo deck and a fixture deck (one GLB, one PNG) exported, opened from `file://` with every
  http(s) request blocked: starts, steps forward and back, no console errors, no network requests, fonts loaded.
- `test/nkexport.mjs`: the NK deck exported (size printed, < 12 MB), opened the same way, all 38 stops walked: no
  "missing:" stand-ins, no errors, each stop's screenshot close to Preview's, frames per second per stop recorded.

## What won't work (said plainly)

- **Speed on the real school computer can't be proven here.** Software rendering is a pessimistic stand-in; if a
  stop is slow there, the fixes are, in order: no shadow pass in the export, cheaper glass for the see-through
  models, simplified models for that stop, then option C.
- `file://` rules differ slightly between browsers. Chrome and Edge are checked; Firefox and Safari are not.
- Draco-compressed models are refused (none in this deck).
