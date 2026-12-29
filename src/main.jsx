import '@/styles/index.css'; // first, so the style of a card can change it
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/app/App.jsx';
import { ShowTimeProvider } from '@/features/clock/ShowTime.jsx';
import ErrorBoundary from '@/shared/components/ErrorBoundary.jsx';
import { LangProvider } from '@/i18n/I18n.jsx';
import AutoTranslate from '@/i18n/AutoTranslate.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LangProvider>
        <ShowTimeProvider>
          <App />
        </ShowTimeProvider>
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
