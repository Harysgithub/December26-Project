import './event-horizon.css';
import { EventHorizonApp } from './EventHorizonApp.js';

const loading = document.querySelector('#loading-state');
const error = document.querySelector('#error-state');
const status = document.querySelector('#render-status');
const app = new EventHorizonApp({
  container: document.querySelector('#horizon-canvas'),
  onStatus: (value) => { status.textContent = value; if (value === 'STATIC STUDY READY' || value === 'ASSET ISSUE') loading.hidden = true; },
  onError: (reason) => { error.hidden = false; error.textContent = `The THz geometry could not be loaded. ${reason.message}`; loading.hidden = true; },
});
app.start();
window.addEventListener('pagehide', () => app.dispose(), { once: true });
