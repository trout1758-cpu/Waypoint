# Design — "How Tumors Disable Natural Killer Cells" Waypoint deck

Date: 2026-12-09 · Source: `2nd Draft - How Tumors Inhibit Natural Killer Cells.pptx`

---

## Intent

Port an existing 13-slide PowerPoint about Portale et al. 2024 (*C/EBPβ-dependent autophagy
inhibition hinders NK cell function in cancer*, Nat Commun 15:10343) into a Waypoint deck, for a
~15-minute BIO 376 group presentation. Three presenters, each able to deliver the whole thing alone.

The talk is carried verbally. **The deck is visuals.** The job is to build the 3D illustration that
accompanies the spoken content — not to reproduce the slides, not to write the presentation, and not
to decide what the audience should be told.

The existing Waypoint deck (`decks/main.json`) is a sandbox, explicitly disowned by the owner. Its
scenes, stops, states and object placement are all discarded. Only its uploaded `.glb` models carry
forward. It is backed up to `decks/sandbox-backup.json` before anything is overwritten.

## Goals

- The 3D world does the explanatory work. Each stop earns its place by showing something.
- The sequence of the PowerPoint is preserved exactly.
- Every PowerPoint slide maps to at least one transition.
- Published figure panels appear as the real images from the paper.
- Models that don't exist get a space-accurate placeholder plus a written render request.

## What text survives

This is a correction to an earlier draft of this document, which had "everything verbatim" as a
goal. That was wrong — the PowerPoint is an unfinished second draft carrying more text than the
owner wants on screen.

**Keep, verbatim:**

- Slide titles and section headers — *"EXPERIMENT 2"*, *"Autophagic Restoration by Independent
  Means"*, *"BEFORE THE CONCLUSION"*.
- The experiment questions — *"Is basal autophagy actually lower inside tumor NK cells?"*
- Short figure labels — *"HUMAN · PATIENTS"*, *"1 · Metformin"*, *"CXCR4 (MFI)"*, figure citations.
- Short card headers where a stop needs an anchor — *"The cells"*, *"The tools"*.
- **Labels inside the 3D space.** Explicitly wanted. `TGF-β`, `CXCR4`, `CXCL12`, `C/EBP-β`,
  `autophagosome`, `lysosome`, `Plerixafor`, `Fig. 5G–H`, and so on.

**Drop:**

- Every explanatory paragraph body. The three-card blocks on slides 5, 7, 9 and 10; the four
  paragraph bodies on slide 12; the closing paragraph on slide 12.

Nothing is reworded, and nothing is written. Text is either carried across untouched or left out.

## Non-goals

- Completing or extending the presentation. The PowerPoint is a second draft and stays that way.
- Porting the PowerPoint's body text. See above.
- Speaker notes, a script, chapter markers, or any presenter tooling.
- Long-term Waypoint architecture work. App improvements are **recorded as proposals**, not built,
  unless the deck is blocked without them.
- Slide 2 (T cell vs NK cell, MHC class I). Cut by the owner — covered verbally.

## Anti-goals

Things that would make this a failure even if it technically worked:

- Added captions, added context, "helpful" explanatory text, or a changed word anywhere.
- A wall of ported paragraph text on screen.
- Motion for its own sake. Dizzying camera work. A flight every twelve seconds.
- Redrawing published data. Values are never re-read off an image and re-plotted.
- Proteins rendered as dense all-atom spaghetti, or as invented blob shapes. Neither extreme.
- **A deck that is uniformly passable.** The owner would rather have a few sections at genuine
  final-product quality than the whole thing at "fine". See the build order.

## Constraints

| Constraint | Source |
|---|---|
| At least one transition per PowerPoint slide. | Owner |
| No teleport between separate spaces mid-slide. | Owner |
| Every stop must have a real purpose. No cap on count. | Owner |
| Titles and 3D labels only; no ported body text. | Owner |
| New models are requested, never generated here. Placeholder meanwhile. | Owner |
| Figures appear as the paper's own images. | Owner, decided |
| Proteins: real fold, simplified geometry. Organelles and cells: stylized. | Owner, decided |
| Sections finished to spec one at a time, not layered across the whole deck. | Owner |

---

## Approaches considered

**World shape** — three ways to lay the presentation out in space:

1. **Tissue and dish side by side in one root space.** Camera travels between them across a visible
   gap.
2. **Separate spaces, teleport between them.** No shared ground. A fade cuts from one world to
   another. *Chosen.*
3. **Depth only.** One tissue world, dive progressively deeper, signal "in vitro" with lighting
   alone.

**Chosen: (2), separate spaces with teleports.** The owner's reasoning: the tissue and the dish are
not two places you could walk between, and pretending otherwise is a lie the visuals would be
telling. Option 1 was rejected for the same reason. Option 3 was rejected because the in-vitro point
is one the PowerPoint already makes (slide 12) and showing it costs almost nothing.

Verified: Waypoint already supports this. `fade`, `pop`, `turn` and `cut` are implemented as an
effect around a hard cut rather than a camera path — `engine.js` `tickFx`/`jump` teleports the view
at the midpoint. No new transition type needed.

**Data figures** — three ways:

1. **The paper's own PNGs, as 2D overlay panels.** *Chosen.*
2. Rebuild natively as Waypoint charts. Rejected: no box-plot or p-value-bracket chart type exists,
   and every value would have to be eyeballed off a published image.
3. Mix of both. Rejected as inconsistent; the hybrid's only gain was animation.

Within (1), a second choice: 3D `picture` objects standing in the scene, versus 2D overlay `image`
items. **Overlay items chosen** — a box plot read at an angle is a box plot you can't read, overlay
items always face the viewer, and matching item ids already morph between stops, which gives the
"panels rise and rearrange" behaviour for free.

**Protein fidelity** — real solved structures, decimated and smoothed: correct fold and silhouette,
no side chains, no all-atom density. Matches the CXCR4 and TGF-β receptor surfaces already in the
deck. Organelles, membranes and whole cells are stylized, because an autophagosome has no solved
structure to render.

---

## The world

Three root-level spaces. Teleport (`fade`) between them; never mid-slide.

```
TISSUE  (root)  — prostate tumour mass, NK cells at its edge. Dark, moody, biological.
│                 Slides 1, 4, 13.
└── MODEL (nested) — the final assembled mechanism: tumour wall at left, schematic
                     NK cell at right. A 3D build of the paper's own diagram.
                     Slide 13 only.

CLINIC  (root)  — the NK therapy cycle as one tableau, read from a high three-quarter
                  angle. Slide 3.

DISH    (root)  — a culture well: NK cells, tumour-conditioned medium, PC3 targets.
│                 Slides 5, 7, 9, 12.
└── CELL (nested) — the schematic NK cell. Slides 5–12.
```

### The schematic cell

`CELL` holds the receptors, the nucleus, the autophagosomes and the mitochondria **in one scene**,
at diagram scale rather than true scale — oversized receptors on the membrane, nucleus visible
inside, autophagosome below. This is exactly what the paper's own figure does, and it is the
reference the final stop lands on.

Consequence, and the reason it matters: the camera moves *within* one scene for the whole of
Experiment 3, so slide 10 (TGF-β at the membrane → C/EBP-β in the nucleus → the dead autophagosome)
never crosses a scene boundary. No nesting inside the cell at all.

**Judgment call, flagged for the owner:** a dive from a parent scene into its child (`DISH` →
`CELL`) is a continuous zoom, not a cut between places, so I'm treating it as allowed mid-slide. No
*teleport* ever happens mid-slide.

### Palette

Taken from the paper's own diagram (slide 13 / `image12.jpg`), because that diagram is where the
deck ends up. The existing molecule colours get replaced with these.

| Thing | Colour |
|---|---|
| Tumour / cancer cells | muted purple `#9B7FB5` |
| NK cell, membrane, cytoplasm | off-white `#E8EDEF` (changed from teal at the owner's request, 2026-12-09) |
| TGF-β | orange `#E0913C`; its receptor keeps its own blue and green chains (changed 2026-12-10: a docked ligand in the same colour vanished into its receptor) |
| CXCL12 | magenta `#ee1b65` (the deck's existing accent); CXCR4 keeps its own lavender, as the paper's figure draws it |
| C/EBP-β | green `#5FA86B` |
| Autophagosome, lysosome | pale blue-grey `#BFD4DC` |
| "Cut here" markers | red |
| "Supplied, not removed" marker | teal |

Red and teal markers follow the owner's own slide 10 wording: *"The red boxes are where they cut.
The teal box is the one test that goes the other way."*

Deck background darkens from the current slate `#475a71` to near-black. Most of this deck is lit
organelles and molecules against empty space, and a mid-tone background washes them out.

---

## Slide → stop map

38 stops (37 in the skeleton; Experiment 3 added "TGF-β arrives" so the ligand is seen before it binds). Most are a small object change with a small camera adjustment, not a flight.

| Slide | Space | Stops | What happens |
|---|---|---|---|
| 1 Title | TISSUE | 1 | Wide, slow drift. NK cell at the tumour edge. Title, citation, authors, course. |
| 3 NK therapies | CLINIC | 2 | The cycle tableau, then a gentle push-in while cells travel the loop once. |
| 4 The Big Question | TISSUE | 1 | Tight, dark, on an NK cell failing at the tumour edge. |
| 5 Experiment 1 setup | DISH → CELL | 5 | Header · paired wells · CYTO-ID lights the vesicles · exit blocked, vesicles pile up (flux) · two cells compared. |
| 6 Experiment 1 data | CELL | 2 | Human panel rises; mouse panel joins it. |
| 7 Experiment 2 setup | CELL → DISH | 4 | Header · metformin arrives, AMPK lights, autophagosomes re-form · the killing assay in the well · prediction framing. |
| 8 Experiment 2 data | DISH → CELL | 3 | Row 1 (metformin) lands and holds · Beclin-1 appears at the phagophore · row 2 (CRISPRa). |
| 9 Experiment 3 setup | DISH | 2 | Header · the candidate field narrows to CXCL12–CXCR4. |
| 10 Experiment 3 chain | CELL | 9 | TGF-β arrives · TGF-β binds · CXCR4 multiplies · cut 1 (LY2109761) · CXCL12 docks · cut 2 (Plerixafor) · signal inward · C/EBP-β on the genes · the autophagosome dies. |
| 11 Experiment 3 data | CELL | 3 | Beat 1 (CXCR4 MFI) · beat 2 (CXCL12 alone) · beat 3 (Plerixafor restores). |
| 12 Limitations | DISH | 4 | The cells · the setting (full pull-out; it is a dish) · the tools · the arrow. |
| 13 The model | TISSUE → MODEL | 2 | Tissue wide, as at the start · dive into the assembled mechanism in a real tumour. |

Slide 8's pacing is deliberate and comes from the owner's own notes: row 1 lands, the objection gets
said out loud, *then* row 2.

---

## Build order

Not layer-by-layer across the whole deck. The owner would rather have a few sections at genuine
final-product quality than the whole deck uniformly passable, and a section that isn't finished can
fall back to its PowerPoint slide as a flat panel with no loss.

**Pass 0 — skeleton.** All 37 stops, all five scenes, every camera position, every surviving title
and label, placeholders for every missing model. The purpose is to make the remaining work visible,
not to look good.

**Then, one section at a time, each finished to spec before the next begins:**

1. **Experiment 3** — slides 9, 10, 11. The core of the paper, the place the mechanism gets
   assembled, and every molecular model it needs already exists in the sandbox. Highest value,
   lowest model dependency.
2. **The final model** — slide 13. The payoff, and it reuses Experiment 3's assembly.
3. **Experiment 1** — slides 5, 6. Depends on the autophagosome, phagophore and lysosome renders.
4. **Experiment 2** — slides 7, 8. Depends on Beclin-1, metformin, AMPK.
5. **Framing and limitations** — slides 1, 4, 12.
6. **The clinic** — slide 3. Lowest value and the easiest to substitute: if the tableau props don't
   land, the PowerPoint's own cycle diagram goes in as a flat panel and nothing is lost.

---

## Models

24 requested, in `docs/model-requests.md`, tiered so the bottom can be dropped. Every missing model
has a labelled placeholder of the correct size in the meantime.

Reused from the sandbox, recoloured to the palette above: six NK cells, four tumour masses, and the
complete Experiment 3 molecular cast — TGF-β receptor bound and unbound, TGF-β dimer, CXCR4 bound
and unbound, CXCL12.

Figure images: the 11 PNGs extracted from the PowerPoint go into `assets/` and the deck's `assets[]`
unchanged, displayed with `fit: 'contain'` so none is cropped.

---

## Left to the builder

- Exact camera framing, azimuth, elevation and zoom per stop.
- Which NK cell variant (lite / medium / animated / crawl / reach) suits each stop.
- Object layout within each scene, within the palette and diagram-scale rules above.
- Transition type per stop: teleports between root spaces use `fade`; everything else is `auto`,
  `swoop` or `direct` as the move warrants. No `pop` or `turn` — too showy for this talk.
- Whether `states` or per-stop `tweaks` express a given change. The owner is unconvinced by states;
  default to tweaks where either would work, since a tweak is local to one stop and easier to reason
  about when editing later.

## App changes

### Built, because the deck is blocked without it

**Per-instance model tint.** Waypoint cannot recolour a `.glb` — `Models.load` keeps the file's own
materials and the `model` object type passes only `height`, `play` and `format`. The palette above
requires recolouring every reused sandbox model, and the owner has said he doesn't like the existing
molecule colours, so this is a blocker rather than a nicety. Adds an optional `tint` field to model
objects, exposed in the editor's object panel.

Care required: `load()` clones the cached model with `SkeletonUtils.clone`, which **shares material
instances by reference**. Tinting a clone's materials in place would recolour every other instance
of the same file — and this deck needs bound and unbound CXCR4, the same geometry at two colours, on
screen together. Each material must be cloned before tinting. A regression test pins it.

### Proposals only, not built

1. **A `figure` overlay type.** Image, caption, frame and a "rise" entrance as one item, instead of a
   hand-assembled rect + image + text per panel.
2. **Camera-follows-object motion.** A motion type that tracks a moving object rather than orbiting a
   fixed focus.
3. **Per-stop colour tweak.** Per-object `tint` is being built; changing colour *at one stop* still
   needs a duplicate object, because `tweaks[id].style` doesn't cover it.
4. **A scene-local scale cheat.** Diagram-scale layout is done by hand here. A per-object "display
   scale" separate from true scale would make schematic scenes much faster to lay out.
5. **Tablet: the opening sync can drop text you are typing.** About 1.5 s after the app opens it checks
   GitHub. If a newer deck is waiting and nothing on the tablet counts as edited yet, it fetches that deck and
   reloads, and text typed into a box but not yet applied (that happens on Enter or on leaving the box) is lost.
   Fix: apply the box that has the cursor before deciding, so the sync asks instead of reloading. Found
   2026-12-11, when `test/android.mjs` raced it.

None of these block the deck.
