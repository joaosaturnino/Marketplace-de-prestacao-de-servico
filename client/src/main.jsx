import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.jsx';
import { ConnectivityStatus } from './components/ConnectivityStatus.jsx';
import { DeveloperEasterEgg } from './components/DeveloperEasterEgg.jsx';
import '@fontsource/montserrat/latin.css';
import '@fontsource/montserrat/latin-ext.css';
import './styles.css';
import './design-system.css';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <ConnectivityStatus />
      <App />
      <DeveloperEasterEgg />
    </AppErrorBoundary>
  </React.StrictMode>
);
