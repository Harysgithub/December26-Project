# 3D Asset Library

Keep the original files, editable work, and approved web exports separate. The folder names use exhibit IDs so each asset stays grouped with its references, previews, and notes.

```text
assets/3d/
├── exhibits/
│   ├── 001-city/
│   │   ├── source/       # Original downloads and received files; keep unchanged
│   │   ├── working/      # Blender scenes and editable project files
│   │   ├── exports/      # Approved, web-ready GLB/GLTF files
│   │   ├── references/   # Reference images and source links
│   │   ├── previews/     # Renders, turntables, and review screenshots
│   │   └── metadata/     # Attribution, license, scale, and change notes
│   └── 002-bike/         # Same folders, ready for the bike exhibit
├── shared/
│   ├── textures/         # Reusable texture maps
│   ├── materials/        # Reusable material libraries
│   └── environments/     # HDRI and environment maps
└── archive/              # Retired or superseded assets
```

## File flow

1. Put received or downloaded originals in the exhibit's `source/` folder. Keep an untouched copy.
2. Work on copies in `working/`; keep linked textures and Blender files together where practical.
3. Put reviewed, optimized exports in `exports/`. Include a version in the filename, such as `002-bike-exhibit-v001.glb`.
4. Connect the chosen web export to the app. The city model remains served from `public/city-2017.glb`; the bike GLB is bundled directly from this library when the app builds.
5. Record the source, license/attribution, units, and export details in `metadata/` before publishing.

For the bike, `npm run assets:bike:convert` rebuilds the GLB from `source/originals/assembly/Assem2.STEP` and refreshes the export metadata and explode-offset layout. The CAD reader is a development dependency and is not bundled into the website.

Use lowercase names with hyphens, an exhibit ID, and a version for exports. Move superseded files to `archive/` only when they are no longer referenced by the app or a working Blender scene.
