import { CityScene, EXHIBITS } from './CityScene.js';
import { MorphismWheel } from './morphism/MorphismWheel.js';
import { MorphismWheelController } from './morphism/MorphismWheelController.js';
import { CinematicCamera } from './cinematics/CinematicCamera.js';
import './style.css';

const $ = (selector) => document.querySelector(selector);
const elements = {
  scene: $('#scene-container'), loading: $('#loading-state'), error: $('#model-error'),
  status: $('#render-status'), footerStatus: $('#footer-status'), led: $('#status-led'),
  number: $('#active-exhibit-number'), category: $('#active-exhibit-category'),
  title: $('#active-exhibit-title'), description: $('#active-exhibit-description'),
  classification: $('#model-classification'), year: $('#model-year'), geometry: $('#geometry-info'),
  scale: $('#scale-info'), footerNumber: $('#footer-exhibit-number'), footerTitle: $('#footer-exhibit-title'),
  fieldNumber: $('#field-note-number'), fieldYear: $('#field-note-year'),
  explodeControl: $('#explode-control'), explode: $('#explode-intensity'), explodeValue: $('#explode-value'),
  morphismTitle: $('#morphism-title'), morphismDescription: $('#morphism-description'), morphismTraits: $('#morphism-traits'),
  morphismCount: $('#morphism-count'), morphismSwatch: $('#morphism-swatch'),
};
const setStatus = (text, ready = false) => {
  elements.status.textContent = text;
  elements.footerStatus.textContent = text;
  elements.led.classList.toggle('is-ready', ready);
};

let scene;
const sceneCallbacks = {
  onLoading(exhibit) {
    elements.loading.hidden = false;
    elements.loading.querySelector('span:last-of-type').textContent = `Preparing ${exhibit.title}`;
    elements.loading.querySelector('small').textContent = 'Loading source geometry';
    elements.error.hidden = true;
    elements.explodeControl.hidden = true;
    elements.geometry.textContent = 'Loading…';
    elements.scale.textContent = '—';
    setStatus('LOADING MODEL');
  },
  onLoaded({ exhibit, geometry, scale, canExplode }) {
    elements.loading.hidden = true;
    elements.error.hidden = true;
    elements.geometry.textContent = geometry;
    elements.scale.textContent = scale;
    elements.explodeControl.hidden = !canExplode;
    elements.explode.value = '0';
    elements.explodeValue.value = '0%';
    elements.explodeValue.textContent = '0%';
    syncSurfaceControls();
    setStatus(`${exhibit.id} · MODEL READY`, true);
  },
  onSourceError(exhibit, error) {
    console.error(`Unable to load exhibit ${exhibit.id}:`, error);
    elements.loading.hidden = true;
    elements.error.hidden = false;
    elements.error.querySelector('p').textContent = exhibit.fallback
      ? 'The city model could not be found. Showing the supplied reference render.'
      : 'This model could not be loaded. Check that its exported GLB is present.';
    elements.geometry.textContent = 'Source unavailable';
    setStatus('MODEL UNAVAILABLE');
  },
  onFallback() { elements.error.hidden = false; setStatus('REFERENCE IMAGE · MODEL UNAVAILABLE'); },
  onReferenceError(error) { console.error('Unable to load the city reference image:', error); },
};

scene = new CityScene(elements.scene, sceneCallbacks);
const cinematicCamera = new CinematicCamera({ camera: scene.app.camera, controls: scene.controls, canvas: scene.app.renderer.domElement });
const cinematicStatus = $('#cinematic-status');
scene.app.onUpdate((delta) => {
  cinematicCamera.update(delta);
  if (!cinematicCamera.active && cinematicStatus.textContent !== 'READY') cinematicStatus.textContent = 'READY';
});
const cinematicDuration = $('#cinematic-duration');
const cinematicDurationValue = $('#cinematic-duration-value');
cinematicDuration.addEventListener('input', () => {
  cinematicCamera.setDuration(Number(cinematicDuration.value));
  cinematicDurationValue.textContent = `${Number(cinematicDuration.value).toFixed(1)} s`;
});
for (const button of document.querySelectorAll('[data-cinematic]')) {
  button.addEventListener('click', () => {
    cinematicCamera.play(button.dataset.cinematic);
    cinematicStatus.textContent = button.textContent.toUpperCase();
  });
}
$('#cinematic-stop').addEventListener('click', () => {
  cinematicCamera.stop({ restore: true });
  cinematicStatus.textContent = 'READY';
});

function syncSurfaceControls() {
  const wireframe = Boolean(scene?.wireframe);
  $('#solid-mode').classList.toggle('active', !wireframe);
  $('#wire-mode').classList.toggle('active', wireframe);
  $('#solid-mode').setAttribute('aria-pressed', String(!wireframe));
  $('#wire-mode').setAttribute('aria-pressed', String(wireframe));
}

let atmosphereTransitionTimeout;
function showVisualStyle(style, index) {
  const viewport = $('#exhibit');
  viewport.classList.remove('atmosphere-visible');
  clearTimeout(atmosphereTransitionTimeout);
  atmosphereTransitionTimeout = setTimeout(() => {
    document.documentElement.dataset.visualStyle = style.id;
    viewport.classList.add('atmosphere-visible');
  }, 190);
  scene.applyVisualStyle(style.id);
  elements.morphismTitle.textContent = style.name;
  elements.morphismDescription.textContent = style.description;
  elements.morphismTraits.textContent = style.traits;
  elements.morphismCount.textContent = `${String(index + 1).padStart(2, '0')} / 09`;
  const accent = style.material.color ?? '#9b83e8';
  elements.morphismSwatch.style.background = accent;
  elements.morphismSwatch.style.boxShadow = `0 0 14px ${accent}88`;
  syncSurfaceControls();
}

const morphismWheel = new MorphismWheel(scene.app.camera, scene.app.scene);
scene.app.onUpdate(() => morphismWheel.syncCamera());
const morphismController = new MorphismWheelController({
  hitArea: $('#morphism-wheel-hit-area'),
  canvas: scene.app.renderer.domElement,
  camera: scene.app.camera,
  wheel: morphismWheel,
  onSelect: showVisualStyle,
});
scene.onCameraChanged = (camera) => {
  cinematicCamera.setCamera(camera);
  morphismWheel.setCamera(camera);
  morphismController.setCamera(camera);
};
$('#morphism-prev').addEventListener('click', () => morphismController.moveBy(-1));
$('#morphism-next').addEventListener('click', () => morphismController.moveBy(1));

function activateExhibit(exhibit) {
  cinematicCamera.stop({ restore: false });
  cinematicStatus.textContent = 'READY';
  const wheelAvailable = exhibit.key === 'city';
  morphismWheel.setVisible(wheelAvailable);
  morphismController.setEnabled(wheelAvailable);
  document.title = `The Unknown Atlas — Exhibit ${exhibit.id}`;
  elements.number.textContent = exhibit.id;
  elements.category.textContent = exhibit.category;
  elements.title.textContent = exhibit.title;
  elements.description.textContent = exhibit.description;
  elements.classification.textContent = exhibit.classification;
  elements.year.textContent = exhibit.year;
  elements.fieldNumber.textContent = exhibit.id;
  elements.fieldYear.textContent = exhibit.year;
  elements.footerNumber.textContent = exhibit.id;
  elements.footerTitle.textContent = exhibit.title.toUpperCase();
  for (const [id, key] of [['nav-city', 'city'], ['nav-bike', 'bike']]) {
    const link = $(`#${id}`);
    const active = key === exhibit.key;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  scene.setWireframe(false);
  $('#solid-mode').classList.add('active');
  $('#wire-mode').classList.remove('active');
  $('#solid-mode').setAttribute('aria-pressed', 'true');
  $('#wire-mode').setAttribute('aria-pressed', 'false');
  scene.setExplode(0);
  scene.setExhibit(exhibit);
}

for (const [id, mode] of [['projection-perspective', 'perspective'], ['projection-isometric', 'isometric']]) {
  $(`#${id}`).addEventListener('click', () => {
    cinematicCamera.stop({ restore: false });
    cinematicStatus.textContent = 'READY';
    scene.setProjection(mode);
    for (const [buttonId, buttonMode] of [['projection-perspective', 'perspective'], ['projection-isometric', 'isometric']]) {
      const button = $(`#${buttonId}`);
      const active = buttonMode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  });
}

$('#nav-city').addEventListener('click', (event) => { event.preventDefault(); activateExhibit(EXHIBITS[0]); });
$('#nav-bike').addEventListener('click', (event) => { event.preventDefault(); activateExhibit(EXHIBITS[1]); });
$('#reset-camera').addEventListener('click', () => { cinematicCamera.stop({ restore: false }); cinematicStatus.textContent = 'READY'; scene.reset(); });
const autoRotateButton = $('#auto-rotate');
function syncAutoRotateControl() {
  const rotating = scene.autoRotate;
  autoRotateButton.setAttribute('aria-pressed', String(rotating));
  autoRotateButton.setAttribute('aria-label', `${rotating ? 'Pause' : 'Play'} model rotation`);
  autoRotateButton.title = `${rotating ? 'Pause' : 'Play'} model rotation`;
  $('#auto-rotate-icon').textContent = rotating ? 'Ⅱ' : '▶';
  $('#auto-rotate-label').textContent = rotating ? 'Pause' : 'Play';
}
autoRotateButton.addEventListener('click', () => {
  scene.setAutoRotate(!scene.autoRotate);
  syncAutoRotateControl();
});
scene.controls.addEventListener('start', syncAutoRotateControl);
const rotationSpeed = $('#rotation-speed');
const rotationSpeedValue = $('#rotation-speed-value');
rotationSpeed.addEventListener('input', () => {
  const scale = Number(rotationSpeed.value);
  scene.setAutoRotateSpeed(scale);
  rotationSpeedValue.textContent = `${scale.toFixed(1)}×`;
  updateRange(rotationSpeed);
});
$('#solid-mode').addEventListener('click', () => {
  scene.setWireframe(false);
  $('#solid-mode').classList.add('active'); $('#wire-mode').classList.remove('active');
  $('#solid-mode').setAttribute('aria-pressed', 'true'); $('#wire-mode').setAttribute('aria-pressed', 'false');
});
$('#wire-mode').addEventListener('click', () => {
  scene.setWireframe(true);
  $('#wire-mode').classList.add('active'); $('#solid-mode').classList.remove('active');
  $('#wire-mode').setAttribute('aria-pressed', 'true'); $('#solid-mode').setAttribute('aria-pressed', 'false');
});
const light = $('#light-intensity');
const updateRange = (input) => {
  const min = Number(input.min), max = Number(input.max), value = Number(input.value);
  input.style.background = `linear-gradient(90deg,var(--cyan) ${((value - min) / (max - min)) * 100}%,var(--range-track) ${((value - min) / (max - min)) * 100}%)`;
};
light.addEventListener('input', () => { $('#light-value').textContent = Number(light.value).toFixed(1); scene.setIntensity(Number(light.value)); updateRange(light); });
elements.explode.addEventListener('input', () => {
  const value = Number(elements.explode.value);
  elements.explodeValue.value = `${value}%`;
  elements.explodeValue.textContent = `${value}%`;
  scene.setExplode(value / 100);
  updateRange(elements.explode);
});
$('#theme-toggle').addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('unknown-atlas-theme', theme); } catch {}
  const next = theme === 'light' ? 'dark' : 'light';
  $('#theme-toggle-icon').textContent = next === 'light' ? '☼' : '☾';
  $('#theme-toggle').setAttribute('aria-label', `Switch to ${next} theme`);
  $('#theme-toggle').title = `Switch to ${next} theme`;
  $('#theme-toggle-label').textContent = next.toUpperCase();
});
for (const [id, time] of [['day-mode', 'day'], ['night-mode', 'night']]) {
  $(`#${id}`).addEventListener('click', () => {
    scene.setTimeOfDay(time);
    for (const [buttonId, buttonTime] of [['day-mode', 'day'], ['night-mode', 'night']]) {
      const button = $(`#${buttonId}`), active = buttonTime === time;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  });
}
updateRange(light);
updateRange(elements.explode);
updateRange(rotationSpeed);
const initialTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
$('#theme-toggle-label').textContent = initialTheme === 'light' ? 'DARK' : 'LIGHT';
$('#theme-toggle-icon').textContent = initialTheme === 'light' ? '☾' : '☼';
$('#theme-toggle').setAttribute('aria-label', `Switch to ${initialTheme === 'light' ? 'dark' : 'light'} theme`);
$('#theme-toggle').title = `Switch to ${initialTheme === 'light' ? 'dark' : 'light'} theme`;
scene.setIntensity(Number(light.value));
activateExhibit(EXHIBITS[0]);
window.addEventListener('pagehide', () => {
  cinematicCamera.dispose();
  scene.controls.removeEventListener('start', syncAutoRotateControl);
  morphismController.dispose();
  morphismWheel.dispose();
  scene.dispose();
}, { once: true });
