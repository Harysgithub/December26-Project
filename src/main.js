import './style.css';
import { CityScene } from './CityScene.js';

const $ = (selector) => document.querySelector(selector);
const loading = $('#loading-state');
const errorPanel = $('#model-error');
const renderStatus = $('#render-status');
const footerStatus = $('#footer-status');
const statusLed = $('#status-led');
const geometryInfo = $('#geometry-info');
const scaleInfo = $('#scale-info');
const themeButton = $('#theme-toggle');
const themeIcon = $('.theme-icon');
const themeLabel = $('#theme-toggle-label');
const themeMeta = $('meta[name="theme-color"]');
const lightInput = $('#light-intensity');
const lightOutput = $('#light-value');
const dayButton = $('#day-mode');
const nightButton = $('#night-mode');

function setStatus(label, state = 'ready') {
  renderStatus.textContent = label;
  footerStatus.textContent = label;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--cyan').trim() || '#55C9E8';
  const ledColor = state === 'error' ? '#c18a39' : accent;
  statusLed.style.background = ledColor;
  statusLed.style.boxShadow = `0 0 7px color-mix(in srgb, ${ledColor}, transparent 55%)`;
}

const scene = new CityScene($('#scene-container'), {
  onLoaded: ({ geometry, scale }) => {
    loading.hidden = true;
    errorPanel.hidden = true;
    geometryInfo.textContent = geometry;
    scaleInfo.textContent = scale;
    setStatus('MODEL READY');
  },
  onSourceError: () => {
    errorPanel.hidden = false;
    errorPanel.querySelector('p').textContent = 'The original city model could not be found at city-2017.glb. Showing the supplied reference render.';
    geometryInfo.textContent = 'Reference only';
    scaleInfo.textContent = '—';
    setStatus('SOURCE MODEL MISSING', 'error');
  },
  onFallback: () => {
    loading.hidden = true;
    geometryInfo.textContent = 'PNG reference';
    setStatus('REFERENCE VIEW · ORBIT ENABLED', 'error');
  },
  onReferenceError: () => {
    loading.hidden = true;
    errorPanel.hidden = false;
    errorPanel.querySelector('p').textContent = 'Neither the original city model nor its reference render could be loaded.';
    setStatus('EXHIBIT ASSET UNAVAILABLE', 'error');
  },
});

function updateLightTrack() {
  const value = Number(lightInput.value);
  const percent = ((value - Number(lightInput.min)) / (Number(lightInput.max) - Number(lightInput.min))) * 100;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--cyan').trim();
  const track = getComputedStyle(document.documentElement).getPropertyValue('--range-track').trim();
  lightInput.style.background = `linear-gradient(90deg,${accent} ${percent}%,${track} ${percent}%)`;
}

function applyTheme(theme, persist = true) {
  const nextTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = nextTheme;
  const targetLabel = nextTheme === 'dark' ? 'LIGHT' : 'DARK';
  const actionLabel = `Switch to ${nextTheme === 'dark' ? 'light' : 'dark'} theme`;
  themeIcon.textContent = nextTheme === 'dark' ? '☼' : '☾';
  themeLabel.textContent = targetLabel;
  themeButton.setAttribute('aria-label', actionLabel);
  themeButton.title = actionLabel;
  themeMeta.content = nextTheme === 'light' ? '#EEF2F4' : '#080D18';
  scene.setTheme(nextTheme);
  updateLightTrack();
  if (persist) {
    try { localStorage.setItem('unknown-atlas-theme', nextTheme); } catch {}
  }
}

themeButton.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
});
applyTheme(document.documentElement.dataset.theme || 'dark', false);

function applyTimeOfDay(timeOfDay, persist = true) {
  const nextTime = timeOfDay === 'day' ? 'day' : 'night';
  scene.setTimeOfDay(nextTime);
  dayButton.classList.toggle('active', nextTime === 'day');
  nightButton.classList.toggle('active', nextTime === 'night');
  dayButton.setAttribute('aria-pressed', String(nextTime === 'day'));
  nightButton.setAttribute('aria-pressed', String(nextTime === 'night'));
  if (persist) {
    try { localStorage.setItem('unknown-atlas-time-of-day', nextTime); } catch {}
  }
}

dayButton.addEventListener('click', () => applyTimeOfDay('day'));
nightButton.addEventListener('click', () => applyTimeOfDay('night'));
let savedTimeOfDay = 'night';
try {
  savedTimeOfDay = localStorage.getItem('unknown-atlas-time-of-day') === 'day' ? 'day' : 'night';
} catch {}
applyTimeOfDay(savedTimeOfDay, false);

$('#reset-camera').addEventListener('click', () => scene.reset());
const solidButton = $('#solid-mode');
const wireButton = $('#wire-mode');
solidButton.addEventListener('click', () => setSurface(false));
wireButton.addEventListener('click', () => setSurface(true));
function setSurface(wireframe) {
  scene.setWireframe(wireframe);
  solidButton.classList.toggle('active', !wireframe);
  wireButton.classList.toggle('active', wireframe);
  solidButton.setAttribute('aria-pressed', String(!wireframe));
  wireButton.setAttribute('aria-pressed', String(wireframe));
}

lightInput.addEventListener('input', () => {
  const value = Number(lightInput.value);
  lightOutput.value = value.toFixed(1);
  lightOutput.textContent = value.toFixed(1);
  updateLightTrack();
  scene.setIntensity(value);
});

window.addEventListener('beforeunload', () => scene.dispose(), { once: true });

if (import.meta.hot) {
  import.meta.hot.dispose(() => scene.dispose());
}
