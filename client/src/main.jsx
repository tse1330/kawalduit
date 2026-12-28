import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary, { tryReloadForChunkError } from './components/ErrorBoundary';
import { applyThemeToDocument, getStoredAuraMode, getStoredTheme } from './lib/themes';
import './index.css';

applyThemeToDocument(getStoredTheme(), getStoredAuraMode());

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  tryReloadForChunkError();
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing || !navigator.onLine) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .catch((err) => {
        console.error('Service worker registration failed:', err);
      });
  });
}
