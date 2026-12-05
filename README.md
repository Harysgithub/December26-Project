# The Unknown Atlas

A small scientific observatory for exploring unusual architectural and mathematical objects. Built with Vite, vanilla JavaScript, and Three.js.

## Run it

```sh
npm install
npm run dev
```

## Exhibit asset

The viewer looks for the source model at `public/city-2017.glb`. Add the original GLB there to enable the complete 3D exhibit. Until then, the app displays the supplied `City Render 2017.png` reference image and reports that source geometry is unavailable. It does not fabricate replacement city geometry.

## Build

```sh
npm run build
npm run preview
```

`src/CityScene.js` owns the Three.js scene, model loading, camera, viewport day/night environment, and rendering controls. `src/main.js` connects those controls and the persistent interface theme to the UI. `src/ThreeApp.js` remains the scene and renderer lifecycle wrapper.

## 3D assets

Use the exhibit-based asset folders and catalog in [`assets/3d/README.md`](assets/3d/README.md) and [`assets/3d/CATALOG.md`](assets/3d/CATALOG.md). The current city model remains in `public/` so the running exhibit is not disrupted.
