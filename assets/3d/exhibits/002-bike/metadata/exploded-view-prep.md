# Exploded-view preparation

## Recommended input

- **Most faithful source:** `source/originals/assembly/Assem2.SLDASM`, with its part files left in the preserved source tree. Use this as the master if SolidWorks is available.
- **Best neutral conversion candidate:** `source/originals/assembly/Assem2.STEP`. It is STEP AP214 / `AUTOMOTIVE_DESIGN` and contains 15 product definitions, 21 assembly component occurrences, and 16 solid bodies. This is a better starting point than the IGES export when part names and assembly structure matter.
- **Secondary reference:** `source/originals/assembly/Assem2.IGS`. Keep it unchanged as a fallback exchange file.
- **Visual references:** the four PDFs in `source/originals/3dpdf/` all contain embedded 3D annotations; use them to compare the converted model against the intended assembly.

## Conversion notes

The source tree includes the main assembly, engine subassemblies, and separate wheel, chassis, body, handlebar, swing-arm, exhaust, and engine parts. Preserve those as distinct named GLB nodes with their assembled transforms so the web viewer can animate an exploded state and return to the exact assembled positions.

The existing `Assem2.err` log records 10 trimmed-surface convergence warnings from an earlier STEP import. The converted model has been rendered for a visual check; inspect the affected surfaces against the native CAD/PDF view before treating the export as final.

## Web export target

The first conversion is available as `exports/002-bike-exhibit-v002.glb` with:

- separate named nodes for the assembly components;
- the original assembled positions and orientations;
- consistent units and a centered origin;
- moderate mesh density suitable for a browser;
- no unnecessary duplicate hidden bodies.

The conversion contains 21 named component occurrences, 65 mesh sections, and 72,622 triangles. Its dimensions are approximately 0.260 × 0.133 × 0.089 m; coordinates were converted from millimeters to meters and the origin was centered. See `metadata/model-export.json` for the full list and `metadata/exploded-view-layout.json` for centroid-based starting offsets.

The browser viewer animates node offsets from their saved assembled transforms, rather than baking the exploded arrangement into the geometry. Exhibit 002 exposes this through a reversible exploded-view slider, alongside orbit, zoom, pan, reset, lighting, and wireframe controls.

The export was created locally with the development-only `occt-import-js` STEP reader and Three.js GLTF exporter and is integrated as exhibit 002. The source surface warnings still warrant a native CAD comparison before a public release.
