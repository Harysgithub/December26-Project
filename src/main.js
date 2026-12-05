import { CityScene, EXHIBITS } from './CityScene.js';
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

function activateExhibit(exhibit) {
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

$('#nav-city').addEventListener('click', (event) => { event.preventDefault(); activateExhibit(EXHIBITS[0]); });
$('#nav-bike').addEventListener('click', (event) => { event.preventDefault(); activateExhibit(EXHIBITS[1]); });
$('#reset-camera').addEventListener('click', () => scene.reset());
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
  scene.setTheme(theme);
  const next = theme === 'light' ? 'dark' : 'light';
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
const initialTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
scene.setTheme(initialTheme);
$('#theme-toggle-label').textContent = initialTheme === 'light' ? 'DARK' : 'LIGHT';
$('#theme-toggle').setAttribute('aria-label', `Switch to ${initialTheme === 'light' ? 'dark' : 'light'} theme`);
scene.setIntensity(Number(light.value));
activateExhibit(EXHIBITS[0]);
window.addEventListener('pagehide', () => scene.dispose(), { once: true });
