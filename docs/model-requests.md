# Model requests — NK cell deck

24 models, tiered. **Render top-down.** If renders come back rough or slow, cut from the bottom —
everything below Tier 1 has a working placeholder and the deck presents without it.

Each entry has a **Prompt** block that is self-contained: paste the whole thing, nothing else needed.

**Leave your notes under each one.** I read them back before I swap the model in.

> **Uncertainty flag, read this first.** I have deliberately *not* given PDB accession codes. I am
> not confident enough in specific IDs from memory to risk the agent fetching the wrong protein, and
> a wrong structure is worse than no structure. Each protein prompt gives a search term plus a
> description of the expected shape, so the agent (or you) can sanity-check what comes back. If you
> want exact IDs, say so and I'll look them up properly rather than guess.

---

## Standard requirements (already embedded in every prompt — listed here for reference)

- Export **glTF 2.0 binary (`.glb`)**, one file, named exactly as specified.
- **Normalize scale:** longest bounding-box dimension = **2.0 Blender units**. Origin at the
  geometric centre unless the prompt says otherwise. I rescale in Waypoint; consistent input makes
  that reliable.
- **Blender +Z up**, exported with the standard glTF +Y-up conversion on.
- **Apply all transforms and modifiers** before export. No unapplied subdivision.
- **Principled BSDF only. No image textures.** Vertex colours are fine. This keeps files small and
  the deck working offline.
- **No cameras, no lights, no empties** in the export.
- **Shade smooth** with auto-smooth around 30°, except where a prompt asks for flat facets.
- Stay inside the stated triangle budget. These load in a browser alongside twenty other models.

---

# TIER 1 — the deck does not work without these

## 1. `autophagosome_cutaway.glb`

**Vision.** The subject of the entire paper, and there is currently no model of it anywhere. A
double-membrane sphere, cut open on one side so you can see both membranes and the cargo trapped
between them. It should read instantly as "a bag that has swallowed something."

**Goes.** Inside the schematic NK cell, below the nucleus. Present in Experiments 1, 2 and 3, and in
the final model where it gets the red ✗ from the paper's own diagram. Appears more times than any
other new model.

**Prompt.**
```
Model a cutaway autophagosome as a single .glb file named autophagosome_cutaway.glb.

SHAPE. A roughly spherical double-membrane vesicle, representing a real diameter of about
0.8 micrometres. Slightly irregular, not a perfect sphere — low-frequency lumpiness, about 8%
deviation from a sphere, so it reads as a soft biological membrane rather than a ball.

Cut away a wedge of about 100 degrees from the front, like a Pac-Man bite taken out of one side, so
the interior is visible. The cut faces must be solid and capped, showing the membrane in
cross-section as a sandwich: outer leaflet, gap, inner leaflet.

TWO MEMBRANES. Build genuinely separate outer and inner membranes, each a closed shell with its own
thickness. The gap between them should be about 4% of the overall diameter. The inner membrane
follows the outer one but is not a perfect copy — let it deviate slightly so the gap varies a little.

CARGO. Inside the inner membrane, 5 to 7 small irregular blobs of varied size representing engulfed
cytoplasmic material, plus one small cylindrical capsule with faint lengthwise ridges representing
a swallowed mitochondrion. The cargo should sit loosely, not touching, not centred — scattered as if
it fell in. Cargo occupies roughly 35% of the inner volume.

MATERIALS. Three materials.
  "membrane"      — base colour #BFD4DC, roughness 0.45, metallic 0, transmission 0.25
  "membrane_edge" — the cut cross-section faces, base colour #7FA3B0, roughness 0.6
  "cargo"         — base colour #8FA8A0, roughness 0.75

TOPOLOGY. Quad-dominant. Target 12,000 triangles total, hard ceiling 18,000. Shade smooth with
auto-smooth at 30 degrees, but keep the cut cross-section faces flat-shaded so the cut reads as a
clean slice rather than a soft fold.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties in the export.
```

**Your notes:**

---

## 2. `phagophore.glb`

**Vision.** The autophagosome before it closes — an open crescent cup, mid-swallow. Shown alongside
the finished autophagosome so the audience sees that these things get *built*, which is the whole
point of Beclin-1 and of "flux."

**Goes.** Inside the cell. Slide 5 (what autophagy is), slide 7 (metformin switches formation back
on), slide 8 (Beclin-1 nucleates it).

**Prompt.**
```
Model a phagophore — an incomplete, still-open autophagosome — as phagophore.glb.

SHAPE. A crescent cup: a double-membrane sheet curved around until its two ends nearly meet, leaving
an opening of about 70 degrees. Think of a sphere of about 0.6 micrometres real diameter with a
third of it missing, the remaining shell curved inward at both rims as if closing. The open mouth
should face +X.

Both rims should be rounded and slightly thickened, not knife-edged — a closing membrane bulges at
its lip.

TWO MEMBRANES. As with a full autophagosome, build separate outer and inner membrane sheets with a
visible gap of about 4% of overall diameter, joined and sealed around the open rim so the sandwich
reads clearly from any angle.

CARGO. One or two small irregular blobs partway inside the cup, positioned as if being drawn in
through the opening, not yet enclosed.

MATERIALS. Same three as the autophagosome:
  "membrane"      — #BFD4DC, roughness 0.45, metallic 0, transmission 0.25
  "membrane_edge" — #7FA3B0, roughness 0.6
  "cargo"         — #8FA8A0, roughness 0.75

TOPOLOGY. Quad-dominant. Target 9,000 triangles, ceiling 14,000. Shade smooth, auto-smooth 30
degrees.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 3. `lysosome.glb`

**Vision.** The exit. Autophagy only counts if the autophagosome reaches a lysosome and gets
digested — that fusion is what "flux" measures, and blocking it is the trick the whole CYTO-ID and
LC3-II method rests on.

**Goes.** Inside the cell, near the autophagosomes. Central to slide 5's flux explanation (block the
exit, watch vesicles pile up) and to slides 6 and 11's flux readouts.

**Prompt.**
```
Model a lysosome as lysosome.glb.

SHAPE. A single-membrane spherical vesicle, representing a real diameter of about 0.5 micrometres.
Noticeably denser and more solid-looking than an autophagosome. Mild surface irregularity, about 5%
deviation from a sphere.

Cut away a 90-degree wedge from the front so the interior is visible, with the cut face capped and
showing the single membrane in cross-section — one leaflet pair, clearly thinner than the
autophagosome's double membrane. The contrast between one membrane and two is the point of this
model; make it obvious.

INTERIOR. Fill the inside with a granular, dense lumen: 25 to 40 small spheres of varied size,
packed fairly tightly but not intersecting, representing hydrolytic enzymes and digesting material.
Denser near the centre, sparser near the membrane.

MATERIALS.
  "lyso_membrane" — #9FB8C4, roughness 0.4, metallic 0
  "lyso_edge"     — the cut cross-section, #6E8E9C, roughness 0.6
  "lyso_lumen"    — #C9A86A, roughness 0.8

TOPOLOGY. Quad-dominant for the membrane; the lumen granules can be low-poly icospheres at
subdivision 1. Target 10,000 triangles, ceiling 15,000. Shade smooth on the membrane, auto-smooth
30 degrees; cut face flat-shaded.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 4. `nucleus_cutaway.glb`

**Vision.** Where the paper's mechanism lands. C/EBP-β ends up in here binding autophagy gene
promoters, and transcription falls. It needs to be open enough to see into, with a visible nuclear
envelope and pores so the "signal got in" step reads.

**Goes.** Inside the schematic NK cell, upper region — same position as in the paper's own diagram.
Slides 10, 11 and 13.

**Prompt.**
```
Model a cutaway cell nucleus as nucleus_cutaway.glb.

SHAPE. A reniform (kidney-shaped) nucleus, characteristic of a lymphocyte, representing a real
diameter of about 7 micrometres across its longest axis. Indented on one side by roughly 25% of its
width. Smooth overall with gentle low-frequency undulation.

Cut away a 110-degree wedge from the front so the interior is visible. Cap the cut faces.

NUCLEAR ENVELOPE. A genuine double membrane, like the autophagosome's — outer and inner shells with
a visible perinuclear gap of about 2.5% of the nucleus diameter — clearly visible in the cut
cross-section.

NUCLEAR PORES. 18 to 24 pore complexes distributed over the intact (uncut) surface: short rings
sunk into the envelope, each about 3.5% of the nucleus diameter in outer ring diameter, with a
visible central opening and eight subtle radial bumps around the rim. They should read as doorways,
not as decoration.

INTERIOR. Soft, translucent nucleoplasm. Suspended inside: 3 to 5 denser irregular patches
representing heterochromatin, pressed toward the inner envelope rather than floating centrally, and
one larger rounded nucleolus at about 15% of the nucleus diameter, positioned off-centre.

Do NOT model individual DNA strands here — a separate DNA model handles that.

MATERIALS.
  "nuc_envelope"  — #A8C6CF, roughness 0.4, metallic 0, transmission 0.2
  "nuc_edge"      — cut cross-section faces, #6F929D, roughness 0.6
  "nuc_pore"      — #7FA3B0, roughness 0.35
  "nucleoplasm"   — #D6E6EA, roughness 0.6, transmission 0.55
  "chromatin"     — #8FA6B4, roughness 0.75
  "nucleolus"     — #7A94A4, roughness 0.7

TOPOLOGY. Quad-dominant. Target 20,000 triangles, hard ceiling 30,000 — the pores are the expensive
part, so keep each one simple. Shade smooth, auto-smooth 30 degrees; cut faces flat-shaded.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 5. `cebpb_on_dna.glb`

**Vision.** The paper's title names C/EBPβ. This is the moment the whole chain arrives at: a
transcription factor clamped onto DNA, shutting a gene off. It should look like a clamp — two
helices gripping the double helix in its major groove.

**Goes.** Inside the nucleus. Slide 10 (the signal reaches the genes), slide 11, slide 13.

**Prompt.**
```
Model a C/EBP-beta bZIP transcription factor dimer bound to DNA, as cebpb_on_dna.glb.

STRUCTURE SOURCE. Search the RCSB PDB for a C/EBP-beta bZIP domain bound to DNA (search terms:
"CEBPB bZIP DNA complex", "C/EBP beta basic leucine zipper DNA"). If no C/EBP-beta complex is
available, any bZIP-family transcription factor dimer on DNA has the same architecture and is an
acceptable substitute — say in your reply which structure you actually used, so it can be checked.

Do NOT invent the fold. The scissor-grip bZIP shape is distinctive and getting it wrong would
misinform the audience.

EXPECTED SHAPE, as a sanity check. Two long alpha helices twisted around each other into a coiled
coil at the top (the leucine zipper), splaying apart toward the bottom into two basic regions that
each lie in the major groove of a B-form DNA double helix, which runs horizontally beneath them.
The whole thing looks like a pair of scissors or a clothes peg straddling the DNA. The protein spans
roughly 5 nanometres; include about 8 nanometres of DNA, extending past the protein on both sides so
it reads as a strand continuing rather than a short stub.

REPRESENTATION. Not all-atom. Build a smooth molecular surface or a tube/cartoon representation:
  - Protein: a smooth solvent-excluded-style surface, or smooth tubes following the helical
    backbones with a tube radius of about 0.25 nanometres. Either is fine, whichever decimates more
    cleanly. The silhouette must stay correct — two helices twisting together, splaying at the base.
  - DNA: the double helix as two smooth ribbons or tubes spiralling around a common axis, with the
    base pairs as short flat rungs between them. Major and minor grooves must be visibly different
    widths.
  No side chains. No individual atoms. No spheres-per-residue.

DECIMATE. Reduce until the whole model is at or under 15,000 triangles, then shade smooth with
auto-smooth at 40 degrees. The owner's existing receptor models were simplified the same way — match
that look. If decimation starts eating the groove definition in the DNA, stop and report the
triangle count instead of pushing further.

MATERIALS.
  "cebpb"   — #5FA86B, roughness 0.35, metallic 0
  "dna"     — #B8C4CE, roughness 0.4, metallic 0
  "dna_base"— the rungs between the strands, #8D9AA6, roughness 0.5

ORIENTATION. DNA axis along X. Protein above the DNA, on +Z.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre of the whole assembly. Blender +Z up,
standard glTF +Y-up conversion on. Apply all transforms and modifiers. Principled BSDF only, no
image textures. No cameras, lights or empties.
```

**Your notes:**

---

## 6. `mitochondrion_healthy.glb`

**Status.** Delivered as two variants, `mitochondrion_healthy_1.glb` and `mitochondrion_healthy_2.glb`; the deck uses both.

**Vision.** The reference state. Needed so the damaged one means something — and the paper's
limitations slide turns on whether broken mitochondria or broken autophagy comes first.

**Goes.** Inside the cell throughout. Explicitly on slide 12, "The arrow."

**Prompt.**
```
Model a healthy mitochondrion, cut away, as mitochondrion_healthy.glb.

SHAPE. An elongated capsule with rounded ends, representing roughly 0.8 micrometres wide by
2 micrometres long. Gently bent along its length, about 15 degrees of curve, so it looks organic
rather than extruded. Long axis along X.

Cut away the front half lengthwise — a clean longitudinal slice through the long axis — so the
interior is fully visible from +Y. Cap the cut face.

TWO MEMBRANES. An outer membrane, smooth, following the capsule. An inner membrane running parallel
to it with a gap of about 6% of the capsule's width.

CRISTAE. This is the important part. From the inner membrane, 14 to 18 cristae fold inward as flat
plate-like shelves running crosswise to the long axis, each extending about 60% of the way across
the interior, evenly spaced, roughly parallel, slightly wavy. They should read as crisp, regular,
tightly packed, and obviously *organised* — that regularity is what makes the damaged version read
as damaged.

MATRIX. The space between cristae filled with a soft translucent material, with 20 to 30 very small
granules scattered through it.

MATERIALS.
  "mito_outer"  — #7FA6A0, roughness 0.45, metallic 0
  "mito_inner"  — #6B9088, roughness 0.45
  "mito_crista" — #5C8078, roughness 0.5
  "mito_matrix" — #A8C8C0, roughness 0.7, transmission 0.3
  "mito_edge"   — the cut cross-section faces, #44625C, roughness 0.6

TOPOLOGY. Quad-dominant. Target 16,000 triangles, ceiling 24,000. Shade smooth, auto-smooth 30
degrees; cut faces flat-shaded.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 7. `mitochondrion_damaged.glb`

**Vision.** The same organelle, wrecked. Swollen, cristae broken and disordered, membrane blebbing.
Shown next to the healthy one it should need no caption at all.

**Goes.** Inside the cell, in the tumour-suppressed state. Slide 12, "The arrow" — broken autophagy
and damaged mitochondria travel together.

**Prompt.**
```
Model a damaged, swollen mitochondrion, cut away, as mitochondrion_damaged.glb.

This is a deliberately matched pair with a healthy mitochondrion model. Keep the same overall length
and the same cutaway treatment so the two can be shown side by side and compared directly. Everything
that differs should be a consequence of damage, nothing arbitrary.

SHAPE. The same elongated capsule, but swollen: about 1.4 times the width of a healthy one for the
same length, so it looks bloated rather than longer. The outer membrane is uneven — add 3 or 4
rounded blebs bulging outward at irregular points along it, each about 20% of the capsule width.
Long axis along X. Same 15-degree bend.

Cut away the front half lengthwise, same as the healthy version, cap the cut face.

TWO MEMBRANES. Outer membrane as described, blebbed. Inner membrane pulled away from the outer in
places so the intermembrane gap varies widely — tight in some regions, ballooning to three times
normal in others.

CRISTAE — THE KEY DIFFERENCE. Only 5 to 7 cristae remain, and they are wrecked: not parallel, not
evenly spaced, varying wildly in length (some barely stubs), some detached from the inner membrane
entirely and floating free in the matrix as curled fragments, two of them swollen into rounded
vesicle-like blobs rather than flat plates. Large empty regions where cristae used to be. The read
should be "this was organised once."

MATRIX. Noticeably emptier and more transparent than the healthy version. Only 5 to 8 granules,
clumped rather than scattered.

MATERIALS. Same names as the healthy mitochondrion so the two swap cleanly, but desaturated and
shifted toward grey-brown to read as unwell:
  "mito_outer"  — #8A9490, roughness 0.55, metallic 0
  "mito_inner"  — #79837E, roughness 0.55
  "mito_crista" — #6B736F, roughness 0.6
  "mito_matrix" — #B4BBB8, roughness 0.75, transmission 0.45
  "mito_edge"   — #4F5754, roughness 0.65

TOPOLOGY. Quad-dominant. Target 16,000 triangles, ceiling 24,000. Shade smooth, auto-smooth 30
degrees; cut faces flat-shaded.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units — matching the healthy version's normalization, so relative scale is
preserved when both are placed at the same size. Origin at the geometric centre. Blender +Z up,
standard glTF +Y-up conversion on. Apply all transforms and modifiers. Principled BSDF only, no
image textures. No cameras, lights or empties.
```

**Your notes:**

---

# TIER 2 — large quality gain

## 8. `membrane_patch.glb`

**Vision.** Somewhere to mount the receptors. Right now CXCR4 and the TGF-β receptor float in space.
A proper curved bilayer section with visible leaflets makes every Experiment 3 stop look ten times
more credible, for one cheap model.

**Goes.** The schematic cell's surface, under all the receptors. Slides 10, 11, 13.

**Prompt.**
```
Model a curved section of cell plasma membrane as membrane_patch.glb.

SHAPE. A square patch of lipid bilayer, 40 by 40 nanometres, gently curved as if it were part of a
large sphere — a dome rise of about 12% of the patch width across its span, convex toward +Z. The
patch should be a slab with real thickness, not a surface: about 4 nanometres thick, which is about
10% of its width.

BILAYER STRUCTURE. The thickness must read as two leaflets, not one slab. Build it as two layers
meeting at a mid-plane, with a faint but visible seam between them along all four cut edges. The
four edges are exposed cross-sections — cap them and make the two-leaflet sandwich clearly visible
there, because the camera will approach from the side.

SURFACE DETAIL. Subtle lateral undulation across the patch, about 3% of the thickness in amplitude,
so it reads as fluid rather than machined. Do not add individual phospholipid heads — at this scale
it should be a smooth continuous surface.

MATERIALS.
  "mem_outer_leaflet" — #6FB5B0, roughness 0.4, metallic 0, transmission 0.15
  "mem_inner_leaflet" — #58948F, roughness 0.4, metallic 0, transmission 0.15
  "mem_edge"          — the four capped cut edges, #3E6E6A, roughness 0.6

TOPOLOGY. Clean quad grid, roughly 60 by 60 subdivisions. Target 8,000 triangles, ceiling 12,000.
Shade smooth, auto-smooth 30 degrees; edge caps flat-shaded.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre of the patch, on the mid-plane between the
two leaflets — so receptors can be positioned relative to a predictable zero. Blender +Z up,
standard glTF +Y-up conversion on. Apply all transforms and modifiers. Principled BSDF only, no
image textures. No cameras, lights or empties.
```

**Your notes:**

---

## 9. `beclin1.glb`

**Vision.** The protein CRISPRa dials up in Experiment 2. It nucleates the phagophore, so showing it
arrive at a forming membrane is the clearest way to make "BECN1 overexpression rescued flux" mean
something physical.

**Goes.** Inside the cell at the phagophore. Slide 8, row 2.

**Prompt.**
```
Model the Beclin-1 protein (gene BECN1) as beclin1.glb.

STRUCTURE SOURCE. Search the RCSB PDB for Beclin-1 (search terms: "Beclin-1", "BECN1 coiled coil",
"BECN1 BARA domain"). Beclin-1 has been solved in pieces rather than as one full-length structure,
so use the coiled-coil domain and the BARA (beta-alpha repeated, autophagy-specific) domain and
arrange them end to end into one elongated molecule. Say in your reply which structures you used.

If nothing suitable is available, report that rather than inventing a shape.

EXPECTED SHAPE, as a sanity check. Strongly elongated and asymmetric: a long straight alpha-helical
coiled-coil rod at one end — roughly 10 nanometres of parallel twisted helix — joining a more
compact globular domain at the other end built from alternating beta sheets and helices. The overall
proportion is roughly 3:1 long to wide. It should look like a rod with a fist on one end.

REPRESENTATION. Not all-atom. A smooth molecular surface, or smooth tubes following the backbone at
about 0.25 nanometre radius. No side chains, no per-atom spheres. The coiled-coil twist must stay
visible after simplification — that twist is the recognisable feature.

DECIMATE. Reduce to at or under 10,000 triangles, then shade smooth with auto-smooth at 40 degrees.
Match the simplified-surface look of the existing CXCR4 and TGF-beta receptor models in this project.

MATERIALS.
  "beclin1" — #7E6FB5, roughness 0.35, metallic 0

ORIENTATION. Long axis along X, coiled-coil end toward -X, globular domain toward +X.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 10. `metformin.glb`

**Vision.** An ordinary diabetes drug, and the audience should see how absurdly small it is next to
the receptors and the cell. Tiny, sharp, chemical — visually nothing like the soft biological shapes
around it. That contrast is worth having.

**Goes.** Inside the cell, arriving at AMPK. Slide 7. Also slide 12, "the tools."

**Prompt.**
```
Model the small molecule metformin as metformin.glb.

CHEMISTRY. Metformin, C4H11N5, a biguanide: 1,1-dimethylbiguanide. Two guanidine groups joined in a
chain, with a dimethylamine at one end. Five nitrogens, four carbons. Roughly 0.9 nanometres across
at its longest. Build the correct connectivity — this is a real molecule and the structure is
unambiguous; look it up rather than approximating.

REPRESENTATION. Ball-and-stick. Atoms as spheres, bonds as cylinders joining them.
  - Carbon spheres at radius 0.17 of the bond length; nitrogen spheres at 0.19.
  - Bond cylinders at radius 0.06 of bond length.
  - Double bonds as two parallel thinner cylinders.
  - Include hydrogens, at sphere radius 0.11, so the molecule looks complete rather than skeletal.

MATERIALS.
  "atom_C" — #4A4A50, roughness 0.3, metallic 0
  "atom_N" — #3B6FD4, roughness 0.3, metallic 0
  "atom_H" — #E8E8EC, roughness 0.3, metallic 0
  "bond"   — #8A8A92, roughness 0.35, metallic 0.1

TOPOLOGY. Spheres as UV spheres at 16 segments by 12 rings; cylinders at 12 sides. Target 6,000
triangles, ceiling 9,000. Shade smooth throughout.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 11. `plerixafor.glb`

**Vision.** The CXCR4 blocker. An approved drug, and the single most satisfying intervention in the
paper — plug the receptor and both readouts come back. It should visibly *plug* something.

**Goes.** Jammed into CXCR4's binding pocket. Slide 10, cut 2. Slide 11, beat 3. Slide 12, "the
tools."

**Prompt.**
```
Model the small molecule plerixafor (AMD3100) as plerixafor.glb.

CHEMISTRY. Plerixafor, C28H54N8: two 1,4,8,11-tetraazacyclotetradecane (cyclam) macrocyclic rings,
each a 14-membered ring containing four nitrogens, joined by a 1,4-phenylenebis(methylene) linker —
a benzene ring with a CH2 group on each of two para positions, one going to each cyclam. Roughly
1.5 nanometres end to end. Look up the structure; the two-rings-joined-by-a-benzene-bridge shape is
distinctive and is the whole visual point.

REPRESENTATION. Ball-and-stick, matching the metformin model in this project so the two read as the
same kind of object.
  - Carbon spheres at radius 0.17 of bond length; nitrogen at 0.19.
  - Bond cylinders at radius 0.06 of bond length. Aromatic bonds in the benzene ring as alternating
    double bonds, drawn as two parallel thinner cylinders.
  - Include hydrogens at sphere radius 0.11.

CONFORMATION. Pose the two macrocycles roughly perpendicular to the plane of the central benzene
ring, splayed apart rather than folded together, so the silhouette reads as two distinct rings on a
bridge.

MATERIALS.
  "atom_C" — #4A4A50, roughness 0.3, metallic 0
  "atom_N" — #3B6FD4, roughness 0.3, metallic 0
  "atom_H" — #E8E8EC, roughness 0.3, metallic 0
  "bond"   — #8A8A92, roughness 0.35, metallic 0.1

TOPOLOGY. Spheres as UV spheres at 16 by 12; cylinders at 12 sides. Target 12,000 triangles, ceiling
18,000. Shade smooth throughout.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 12. `ly2109761.glb`

**Vision.** The TGF-β receptor blocker, cut point 1. Completes the set of three chemical
interventions, so slide 12's "every rescue is a perturbation" has three objects to point at.

**Goes.** At the TGF-β receptor. Slide 10, cut 1. Slide 12.

**Prompt.**
```
Model the small molecule LY2109761 as ly2109761.glb.

CHEMISTRY. LY2109761, C26H27N5O2, a TGF-beta receptor type I/II dual kinase inhibitor. A
pyrazolo[1,5-a]pyridine fused bicyclic core, linked to a pyridin-2-yl group and to a quinolin-6-yl
group, with a morpholine-containing ethoxy side chain. Roughly 1.4 nanometres across. Look up the
structure — do not approximate the ring systems, as the fused-aromatic silhouette is what makes it
read as a kinase inhibitor rather than a generic blob.

REPRESENTATION. Ball-and-stick, matching the metformin and plerixafor models in this project.
  - Carbon spheres at radius 0.17 of bond length; nitrogen 0.19; oxygen 0.18.
  - Bond cylinders at radius 0.06 of bond length. Aromatic rings drawn with alternating double bonds
    as two parallel thinner cylinders.
  - Include hydrogens at sphere radius 0.11.

CONFORMATION. Pose it roughly planar through the fused aromatic systems, with the morpholine side
chain swinging out of plane, so the molecule has a readable flat face and a three-dimensional tail.

MATERIALS.
  "atom_C" — #4A4A50, roughness 0.3, metallic 0
  "atom_N" — #3B6FD4, roughness 0.3, metallic 0
  "atom_O" — #D4413B, roughness 0.3, metallic 0
  "atom_H" — #E8E8EC, roughness 0.3, metallic 0
  "bond"   — #8A8A92, roughness 0.35, metallic 0.1

TOPOLOGY. Spheres as UV spheres at 16 by 12; cylinders at 12 sides. Target 12,000 triangles, ceiling
18,000. Shade smooth throughout.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 13. `pc3_cancer_cell.glb`

**Vision.** The target. Every "% of specific lysis" number in the deck is this cell dying. It should
look wrong next to an NK cell — bigger, flatter, irregular, with the sprawling attached morphology
of a cultured epithelial cancer line rather than a tidy round lymphocyte.

**Goes.** In the dish as the conditioned-medium source and as the killing-assay target. Slides 5, 7,
8, 9, 12.

**Prompt.**
```
Model a PC3 prostate cancer cell in culture as pc3_cancer_cell.glb.

SHAPE. An adherent epithelial cancer cell spread on a surface — not a sphere. Representing roughly
18 micrometres across and only about 4 micrometres tall at its thickest, so it is distinctly
flattened, about 4.5:1 wide to tall. Irregular outline with 4 to 6 broad, flat extensions
(lamellipodia) sprawling outward at uneven angles and uneven lengths, each tapering to a thin edge.

The cell should look like it has spread and gripped a surface. Flat underside, domed upper surface
rising to its highest point off-centre, over the nucleus.

NUCLEUS BULGE. A clearly visible rounded bulge in the upper surface at about 35% of the cell's
width, positioned off-centre, representing the nucleus pushing up. Do not model the nucleus itself —
just the bulge it makes.

SURFACE DETAIL. Scattered small bumps and short blunt microvilli over the domed region, about 30 of
them, of varied height. The thin spreading edges stay smooth.

MATERIALS.
  "pc3_membrane" — #9B7FB5, roughness 0.5, metallic 0, transmission 0.1
  "pc3_detail"   — the surface bumps, #8A6FA4, roughness 0.55

TOPOLOGY. Quad-dominant. Target 14,000 triangles, ceiling 20,000. Shade smooth, auto-smooth 30
degrees.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units. Origin at the centre of the FLAT UNDERSIDE, not the geometric centre, so
the cell sits correctly on a surface when placed at height zero. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 14. `culture_well.glb`

**Vision.** The container for the entire experimental half of the deck, and the payoff for slide 12
("nearly all the mechanism runs in a dish"). When the camera pulls all the way out on that line, this
is what the audience sees. It needs to be unmistakably a plastic well with liquid in it.

**Goes.** The root of the DISH space. Slides 5 through 12.

**Prompt.**
```
Model a single well of a tissue culture plate, containing medium, as culture_well.glb.

SHAPE. A cylindrical well, representing about 35 millimetres across and 18 millimetres deep —
proportions of a 6-well plate. Wall thickness about 1.5% of the diameter. Flat bottom with a small
interior fillet where the wall meets the floor, about 4% of the diameter in radius. A slight draft
angle of 2 degrees so the wall widens toward the top, as moulded plastic does. A narrow flat rim lip
at the top, about 3% of the diameter wide.

MEDIUM. A separate liquid body filling the well to about 60% of its depth. Its top surface must have
a visible concave meniscus curving up where it meets the wall, rising about 2% of the well diameter
at the edge. This is the detail that makes it read as liquid rather than a plug.

A few small bubbles clinging to the wall at the liquid line — 5 or 6, of varied size, none larger
than 2% of the well diameter.

MATERIALS.
  "well_plastic" — #D8DEE4, roughness 0.25, metallic 0, transmission 0.6, IOR 1.5
  "medium"       — #C8537A, roughness 0.05, metallic 0, transmission 0.85, IOR 1.33
                   (phenol-red culture medium — the pink is correct and recognisable)
  "bubble"       — #FFFFFF, roughness 0.05, transmission 0.95, IOR 1.33

TOPOLOGY. Cylinder at 96 sides so the silhouette stays smooth in close-up. Quad-dominant. Target
10,000 triangles, ceiling 16,000. Shade smooth, auto-smooth 30 degrees, but keep the rim lip edge
sharp.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units. Origin at the centre of the OUTER BOTTOM face, so the well sits on a
surface at height zero. Blender +Z up, standard glTF +Y-up conversion on. Apply all transforms and
modifiers. Principled BSDF only, no image textures. No cameras, lights or empties.
```

**Your notes:**

---

## 15. `ampk.glb`

**Vision.** The link between metformin and autophagy. Slide 7 says metformin "activates AMPK, the
enzyme that senses low cellular energy, and AMPK switches autophagy on" — having the actual enzyme
there turns that sentence into a visible chain of three objects.

**Goes.** Inside the cell, between metformin and the forming phagophore. Slide 7.

**Prompt.**
```
Model the AMPK enzyme (AMP-activated protein kinase) as ampk.glb.

STRUCTURE SOURCE. Search the RCSB PDB for a full-length AMPK heterotrimer (search terms: "AMPK
heterotrimer alpha beta gamma", "AMP-activated protein kinase complex"). Use a complete
three-subunit structure if one is available rather than an isolated kinase domain. Say in your reply
which structure you used.

EXPECTED SHAPE, as a sanity check. Three distinct subunits packed into one asymmetric assembly,
roughly 9 nanometres across: a bilobed kinase domain (alpha subunit) at one end, a small central
scaffolding subunit (beta), and a compact four-fold pseudosymmetric nucleotide-binding subunit
(gamma) at the other end. It should look like three parts stuck together, not one smooth lump.

REPRESENTATION. A smooth molecular surface. No side chains, no per-atom spheres.

COLOUR BY SUBUNIT. Assign a separate material per subunit, so the three-part architecture reads at a
glance — this is the reason to use this protein at all.

DECIMATE. Reduce to at or under 14,000 triangles, then shade smooth with auto-smooth at 40 degrees.
Match the simplified-surface look of the existing CXCR4 and TGF-beta receptor models in this project.

MATERIALS.
  "ampk_alpha" — #E0913C, roughness 0.35, metallic 0
  "ampk_beta"  — #C97A4A, roughness 0.35, metallic 0
  "ampk_gamma" — #B0683F, roughness 0.35, metallic 0

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

# TIER 3 — the therapy cycle tableau

Five simple props. You asked for this to read like a 3D version of the overview chart, not a place
to spend stops, so these are deliberately clean and low-detail. **If these don't land, the existing
diagram image from the PowerPoint goes in as a flat panel instead and nothing is lost.**

## 16. `blood_bag.glb`

**Vision.** Station 1, ISOLATION. A hanging blood collection bag with tubing.

**Prompt.**
```
Model a medical blood collection bag as blood_bag.glb.

SHAPE. A flat plastic pouch, representing about 13 by 19 centimetres, roughly 4 centimetres thick at
its fullest, bulging in the middle and tapering to flat sealed edges about 8 millimetres wide all
round. A hanging hole at the top centre, about 1.5 centimetres across, in a reinforced flat tab.

Two flexible tubes leaving the bottom edge, each about 6 millimetres in diameter: one curving away
and down for about 25 centimetres, ending in a simple tapered connector; one shorter, about 8
centimetres, clamped off. Route them as smooth curves, not straight lines.

CONTENTS. A separate internal body of blood filling about 80% of the pouch volume, with a visible
flat liquid surface near the top.

MATERIALS.
  "bag_plastic" — #E4E8EC, roughness 0.3, metallic 0, transmission 0.55, IOR 1.5
  "blood"       — #8E1420, roughness 0.2, metallic 0
  "tubing"      — #E8ECEE, roughness 0.35, metallic 0, transmission 0.4
  "connector"   — #C6CBD0, roughness 0.4, metallic 0.2

TOPOLOGY. Quad-dominant. Target 6,000 triangles, ceiling 9,000. Shade smooth, auto-smooth 30
degrees; keep the sealed-edge boundary crisp.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the hanging hole, so it can be hung from a point. Blender +Z
up, standard glTF +Y-up conversion on. Apply all transforms and modifiers. Principled BSDF only, no
image textures. No cameras, lights or empties.
```

**Your notes:**

---

## 17. `culture_flask.glb`

**Vision.** Station 3, EXPANSION. The NK cells multiplying.

**Prompt.**
```
Model a T-75 tissue culture flask as culture_flask.glb.

SHAPE. A rectangular flat-sided plastic flask, representing about 24 centimetres long, 9 centimetres
wide and 5 centimetres tall, lying on its broad flat face. One end narrows over about 5 centimetres
into an angled neck rising at 30 degrees, topped by a screw cap about 2.5 centimetres across with
8 shallow vertical grip ridges around it. Rounded corners throughout, about 6 millimetres radius.

Add a slightly raised flat panel on the top face, about 60% of the flask's length, as moulded flasks
have — and three fine horizontal graduation lines on one side wall as shallow grooves.

CONTENTS. A separate liquid body covering the bottom face to a depth of about 1 centimetre, with a
flat surface and a small meniscus up the side walls.

MATERIALS.
  "flask_plastic" — #DDE3E8, roughness 0.2, metallic 0, transmission 0.7, IOR 1.5
  "flask_cap"     — #4A6E8A, roughness 0.45, metallic 0
  "medium"        — #C8537A, roughness 0.05, metallic 0, transmission 0.85, IOR 1.33

TOPOLOGY. Quad-dominant. Target 5,000 triangles, ceiling 8,000. Shade smooth, auto-smooth 30
degrees; keep the cap ridges and graduation lines crisp.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units. Origin at the centre of the bottom face so it rests on a surface at
height zero. Blender +Z up, standard glTF +Y-up conversion on. Apply all transforms and modifiers.
Principled BSDF only, no image textures. No cameras, lights or empties.
```

**Your notes:**

---

## 18. `iv_bag.glb`

**Vision.** Station 4, REINFUSION. The expanded NK cells going back into the patient.

**Prompt.**
```
Model an IV infusion bag as iv_bag.glb.

SHAPE. A flat clear plastic pouch, representing about 15 by 25 centimetres, 5 centimetres thick at
its fullest, bulging in the middle, with flat sealed edges about 8 millimetres wide. A hanging hole
at the top centre, about 2 centimetres across, in a reinforced tab.

At the bottom, two short ports about 1.5 centimetres in diameter and 4 centimetres long, side by
side: one sealed, one with a flexible tube about 7 millimetres in diameter leaving it and curving
down and away for about 35 centimetres, passing through a small roller clamp (a flat rectangular
housing about 4 by 2 centimetres) and ending in a tapered connector.

A blank rectangular label panel on the front face, about 8 by 5 centimetres, as a very slightly
raised flat surface. Leave it blank — no text.

CONTENTS. A separate liquid body filling about 75% of the pouch. Pale, slightly cloudy, with 15 to
20 small suspended cells visible in it as tiny spheres.

MATERIALS.
  "bag_plastic" — #E4E8EC, roughness 0.3, metallic 0, transmission 0.6, IOR 1.5
  "cell_suspension" — #B9B2D6, roughness 0.15, metallic 0, transmission 0.7, IOR 1.34
  "suspended_cell"  — #8E86B4, roughness 0.4, metallic 0
  "tubing"      — #E8ECEE, roughness 0.35, metallic 0, transmission 0.4
  "clamp"       — #5A6066, roughness 0.5, metallic 0.1
  "label"       — #F4F6F8, roughness 0.8, metallic 0

TOPOLOGY. Quad-dominant. Target 7,000 triangles, ceiling 11,000. Shade smooth, auto-smooth 30
degrees; keep sealed edges and the clamp crisp.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the hanging hole. Blender +Z up, standard glTF +Y-up conversion
on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No cameras, lights
or empties.
```

**Your notes:**

---

## 19. `patient_figure.glb`

**Vision.** The centre of the therapy cycle — the cells come from a person and go back to a person.
Deliberately abstract and featureless, matching the simple figure in the PowerPoint's own diagram.
No face, no identity.

**Prompt.**
```
Model a simplified abstract human figure as patient_figure.glb.

STYLE. Featureless and iconographic, like a pictogram made solid — the kind used in medical
diagrams. No face, no hands, no fingers, no clothing, no hair, no gender markers. Smooth rounded
forms throughout. This must not read as a specific person.

SHAPE. Standing upright, arms straight down and held slightly away from the body at about 10 degrees,
legs straight and slightly apart. Representing about 1.75 metres tall, at roughly 7.5 head-heights.

  - Head: a smooth ovoid, no features, no neck taper — joined to the shoulders by a short cylinder.
  - Torso: a rounded slab, broader at the shoulders, tapering slightly to the hips. Front and back
    gently convex, no anatomical detail.
  - Arms and legs: smooth tapering cylinders with rounded caps, no joints modelled, no elbow or knee
    definition. Hands and feet as simple rounded ends, no digits.

Everything joined into one continuous surface with smooth fillets at every junction — no visible
seams where limbs meet the body.

MATERIALS.
  "figure" — #C3D2DC, roughness 0.6, metallic 0

TOPOLOGY. Quad-dominant. Target 6,000 triangles, ceiling 9,000. Shade smooth, auto-smooth 40
degrees.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units. Origin at the centre point between the feet, at ground level, so the
figure stands on a surface at height zero. Facing +Y. Blender +Z up, standard glTF +Y-up conversion
on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No cameras, lights
or empties.
```

**Your notes:**

---

## 20. `centrifuge_tubes.glb`

**Vision.** Station 2, PURIFICATION. A rack of conical tubes with separated layers — the visual
shorthand for "the NK cells got sorted out from everything else."

**Prompt.**
```
Model a rack of centrifuge tubes showing separated layers, as centrifuge_tubes.glb.

RACK. A simple open rectangular frame, representing about 18 by 6 by 5 centimetres, holding four
tubes in a row. Just two horizontal plates joined by four corner posts — the upper plate with four
circular holes the tubes pass through, the lower plate solid as a floor. Plate thickness about
6 millimetres, posts about 8 millimetres square. Rounded edges, about 2 millimetres.

TUBES. Four conical centrifuge tubes, representing 15 millilitres each: a cylinder about 1.7
centimetres across and 10 centimetres tall, tapering over the bottom 2.5 centimetres to a rounded
conical point. A screw cap on top about 2 centimetres across with 10 shallow vertical grip ridges.
Three fine graduation rings on each tube wall.

CONTENTS — the point of the model. Each tube contains three visibly distinct separated layers, as
after density-gradient centrifugation, filling about 70% of the tube:
  - bottom layer, about 45% of the liquid: dark red, settled red cells
  - a thin middle band, about 8%: pale and cloudy, the cell layer
  - top layer, about 47%: pale straw-coloured plasma
Flat horizontal boundaries between layers, with a small meniscus at the top surface.

Make the three layers separate material slots so the banding is unmistakable from a distance.

MATERIALS.
  "rack"        — #3E4A55, roughness 0.55, metallic 0
  "tube_plastic"— #DFE5EA, roughness 0.2, metallic 0, transmission 0.7, IOR 1.5
  "tube_cap"    — #4A6E8A, roughness 0.45, metallic 0
  "layer_red"   — #7E1018, roughness 0.2, metallic 0
  "layer_cells" — #E8E2D0, roughness 0.15, metallic 0, transmission 0.3
  "layer_plasma"— #D9C98A, roughness 0.1, metallic 0, transmission 0.7, IOR 1.34

TOPOLOGY. Cylinders at 32 sides. Quad-dominant. Target 9,000 triangles, ceiling 14,000. Shade
smooth, auto-smooth 30 degrees; keep rack edges, cap ridges and layer boundaries crisp.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units. Origin at the centre of the rack's bottom face. Blender +Z up, standard
glTF +Y-up conversion on. Apply all transforms and modifiers. Principled BSDF only, no image
textures. No cameras, lights or empties.
```

**Your notes:**

---

# TIER 4 — only if the rest came back clean

## 21. `lc3_protein.glb`

**Vision.** LC3-II is literally in slide 6's title ("Autophagic Flux Determined by LC3-II Stain").
Showing it stud the autophagosome membrane makes the measurement concrete instead of abstract.

**Prompt.**
```
Model the LC3B protein (MAP1LC3B) as lc3_protein.glb.

STRUCTURE SOURCE. Search the RCSB PDB for LC3B (search terms: "MAP1LC3B", "LC3B ubiquitin-like
autophagy"). Say in your reply which structure you used.

EXPECTED SHAPE, as a sanity check. A compact globular protein of roughly 3 nanometres, built on a
ubiquitin-like beta-grasp fold — a curved four-to-five-strand beta sheet wrapping around a central
alpha helix — with two additional alpha helices packed against one face at the N-terminal end. Small
and stubby, not elongated.

REPRESENTATION. A smooth molecular surface. No side chains, no per-atom spheres.

DECIMATE. Reduce to at or under 6,000 triangles, then shade smooth with auto-smooth at 40 degrees.
Match the simplified-surface look of the existing CXCR4 and TGF-beta receptor models in this project.

MATERIALS.
  "lc3" — #D4B254, roughness 0.35, metallic 0

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 22. `autolysosome_cutaway.glb`

**Vision.** The end of the road — autophagosome and lysosome fused, contents dissolving. Completes
the flux cycle so "blocking the exit" has a visible thing being blocked.

**Prompt.**
```
Model a cutaway autolysosome — a fused autophagosome and lysosome — as autolysosome_cutaway.glb.

SHAPE. A roughly spherical vesicle representing about 1 micrometre real diameter, slightly larger
than either parent organelle and visibly lumpier, about 12% deviation from a sphere, with one
shallow waist where the two vesicles merged — enough to suggest the fusion without splitting the
shape in two.

Cut away a 100-degree wedge from the front, capped, showing the interior.

MEMBRANE — the key detail. A SINGLE membrane, because the autophagosome's inner membrane has been
digested. In the cut cross-section this must be clearly one leaflet pair, directly contrasting with
the double membrane of the autophagosome model in this project. Leave one small fragment of a second
membrane still visible inside, about 20% of the circumference, partially dissolved with a ragged
free edge — mid-digestion.

INTERIOR. Partly digested cargo: 4 or 5 irregular blobs, smaller and more eroded than in the
autophagosome model, with pitted surfaces. One recognisable but half-dissolved cylindrical capsule,
the remains of a swallowed mitochondrion, broken at one end. Plus a scattering of 20 to 30 small
granules filling the space, as in a lysosome lumen.

MATERIALS.
  "membrane"      — #B0C6CE, roughness 0.45, metallic 0, transmission 0.22
  "membrane_edge" — cut cross-section, #70909C, roughness 0.6
  "membrane_frag" — the dissolving inner fragment, #C4D6DC, roughness 0.5, transmission 0.5
  "cargo"         — #93A49C, roughness 0.8
  "lumen_granule" — #C9A86A, roughness 0.8

TOPOLOGY. Quad-dominant. Target 14,000 triangles, ceiling 20,000. Shade smooth, auto-smooth 30
degrees; cut faces flat-shaded.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units, origin at the geometric centre. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## 23. `flow_cytometer.glb`

**Status.** Dropped by the owner on 2026-12-10: not wanted in the presentation.

**Vision.** "Read on a flow cytometer one cell at a time" — slide 5's own words. A stylised cutaway
of the flow cell, showing single cells in a stream crossing a laser, makes the method visible in one
object.

**Prompt.**
```
Model a stylised flow cytometer flow cell as flow_cytometer.glb.

This is a diagram object, not an accurate instrument. It explains a principle: cells file past a
laser one at a time.

SHAPE. A vertical square-section quartz channel, representing about 4 centimetres tall and 8
millimetres across the outside, with a bore of about 2.5 millimetres running the full height. The
bore narrows in its middle third to about 1.2 millimetres and widens again — the hydrodynamic
focusing nozzle. Cut away the front face of the channel lengthwise so the bore is fully visible.

CELLS. Inside the bore, 9 small spheres in a single-file vertical line, evenly spaced, each about
80% of the narrowed bore width. Above the narrowing they should be slightly scattered off-axis;
through and below the narrowing, perfectly centred — showing the focusing working.

LASER. A horizontal beam crossing the bore at the narrowest point: a thin cylinder about 0.6
millimetres across entering from -X, stopping at the far wall. Where it meets the bore centre, a
small bright flare. One cell sits exactly in the beam and is brightly emissive; the others are not.

DETECTOR. A simple shallow dish about 1.2 centimetres across on the +Y side, angled 30 degrees to
face the intersection point. No internal detail.

MATERIALS.
  "quartz"    — #DCE6EC, roughness 0.1, metallic 0, transmission 0.8, IOR 1.46
  "quartz_cut"— the cut faces, #A8BCC6, roughness 0.5
  "cell"      — #8FA8C4, roughness 0.4, metallic 0
  "cell_lit"  — #FFE9A8, roughness 0.3, emission #FFD866 at strength 4
  "laser"     — #4FC3F7, roughness 0, emission #4FC3F7 at strength 6, transmission 0.6
  "detector"  — #46525C, roughness 0.5, metallic 0.3

TOPOLOGY. Quad-dominant. Target 7,000 triangles, ceiling 11,000. Shade smooth, auto-smooth 30
degrees; keep the channel edges and cut faces crisp.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units. Origin at the centre of the bottom face. Blender +Z up, standard glTF
+Y-up conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures.
No cameras, lights or empties.
```

**Your notes:**

---

## 24. `lab_mouse.glb`

**Vision.** The Pten-null mouse arm runs through Experiments 1 and 2, and right now the mouse data
has nothing to attach to. One clean stylised mouse would anchor every "MOUSE · PTEN-NULL" panel.

**Prompt.**
```
Model a stylised laboratory mouse as lab_mouse.glb.

STYLE. Clean and simplified, like a scientific diagram rather than a realistic animal. No fur
geometry, no whiskers, no claws, no visible teeth. Smooth continuous surfaces. It should read
instantly as "lab mouse" in silhouette and carry no emotional expression at all — this is a figure
in a methods diagram.

SHAPE. Standing on all four legs, body horizontal, representing about 9 centimetres body length plus
an 8 centimetre tail.

  - Body: a smooth elongated ovoid, widest at about 60% back from the nose, tapering gently to the
    hindquarters.
  - Head: a tapered cone blending smoothly into the body with no neck, ending in a slightly rounded
    snout.
  - Ears: two thin rounded discs, about 1 centimetre across, set high on the head at 45 degrees from
    vertical, very slightly cupped.
  - Eyes: two small smooth hemispherical domes, no detail, no highlights modelled.
  - Legs: four short smooth tapering cylinders with rounded ends. No toes. Front legs slightly
    shorter than back.
  - Tail: a long smooth taper from the base of the body, curving gently to one side and resting its
    last third on the ground.

All junctions smoothly filleted into one continuous surface.

MATERIALS.
  "mouse_body" — #E8E4E0, roughness 0.65, metallic 0
  "mouse_ear"  — #D4B8B4, roughness 0.6, metallic 0
  "mouse_eye"  — #2A2A2E, roughness 0.25, metallic 0
  "mouse_tail" — #DCCFC8, roughness 0.6, metallic 0

TOPOLOGY. Quad-dominant. Target 8,000 triangles, ceiling 12,000. Shade smooth, auto-smooth 40
degrees.

OUTPUT. glTF 2.0 binary, .glb, single file. Normalize so the longest bounding-box dimension is
exactly 2.0 Blender units (this includes the tail). Origin at ground level, centred between the four
feet, so the mouse stands on a surface at height zero. Facing +Y. Blender +Z up, standard glTF +Y-up
conversion on. Apply all transforms and modifiers. Principled BSDF only, no image textures. No
cameras, lights or empties.
```

**Your notes:**

---

## Recolouring the models you already have

No re-render needed — I'll do this in Waypoint or by editing the `.glb` materials directly. Listing
it so you know it's handled and can veto any of it.

| Model | Current | Change to |
|---|---|---|
| `TGFb_receptor_*_surface` | blue and green chains | **kept as they are** (changed 2026-12-10: tinted the same orange as TGF-β, a docked ligand vanished into its receptor; the paper's figure draws the receptor blue) |
| `TGF-beta_dimer_surface` | — | orange `#E0913C` |
| `CXCR4_*_surface` | lavender | **kept as they are** (same reason; the paper's figure draws CXCR4 purple) |
| `CXCL12_surface` | — | magenta `#ee1b65` |
| `nucleus_cutaway` | pale blue | slate blue `#6F8FAE`, so the white DNA of `cebpb_on_dna` shows inside it |
| `nk_cell_*` | — | off-white `#E8EDEF` (done 2026-12-10, per your note below) |
| `tumor_*` | — | muted purple `#9B7FB5` |

**Your notes:** Make the NK cells - At least the healthy ones - White. They are... white blood cells, after all. Also, out of all of the things I wanted recolored, the tumor was the one I actually wanted to stay as its original color. If you could change that back to the multicolor it was when I gave it to you; grey with the red blood vessels, that would be great.

---

## Lighter versions of models you already have

The two TGF-β receptor surfaces are about **210,000 triangles each**, four times anything else in the cell.
With the whole Experiment 3 mechanism on screen the cell draws about 1.3 million triangles (the shadow pass
counts everything twice), and roughly a third of that is this one receptor. Same look, fewer triangles:

**Prompt:**

```
Open TGFb_receptor_unbound_surface.glb and TGFb_receptor_bound_surface.glb (Waypoint's assets folder, or the
originals you made them from). For each, make a lighter copy that looks the same at presentation size:
decimate (Collapse, or remesh then shrinkwrap) to a target of 50,000 triangles, ceiling 60,000. Keep the
silhouette of every chain, the blob shape of the kinase domains at the bottom and the ligand-binding domains at
the top, and keep both chain colours (blue and green) exactly as they are. Keep the same orientation (+Z up in
Blender, kinase end down), the same origin and the same scale (longest dimension 2.0 units), so the two files
drop in where the old ones were.

OUTPUT. glTF 2.0 binary, .glb, one file each, named TGFb_receptor_unbound_lite.glb and
TGFb_receptor_bound_lite.glb. Blender +Z up, standard glTF +Y-up conversion on. Apply all transforms and
modifiers. Principled BSDF only, no image textures. No cameras, lights or empties.
```

**Your notes:**
