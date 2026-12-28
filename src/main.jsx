import './tailwind.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './index.css';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { LangProvider } from './i18n/I18n.jsx';
import AutoTranslate from './i18n/AutoTranslate.jsx';
import './components/gray-theme.css';
import './redesign.css';
import './mobile.css';
import './landing.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LangProvider>
        <App />
        <AutoTranslate />
      </LangProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

// Offline use: the built app is cached by a service worker (production build only).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
