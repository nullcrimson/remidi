import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './site/ErrorBoundary';
import { LocaleProvider } from './locale/LocaleProvider';
import { startAddress, startLocale, startTranslator } from './locale/startLocale';
import { track } from './stats/stats';
import { meet, watchUnhandled } from './stats/trouble';
import { errorLine } from './stats/crash';
import type { Locale } from './generated/i18n';
import { browserRuntime } from './convert/run/runtime';
import { loadTranslator } from './locale/i18n';
import { applyDocument, pathLocale, storedLocale } from './locale/locale';
import './index.css';

watchUnhandled();
const runtime = browserRuntime();
const path = pathLocale();
const start = startLocale(path, storedLocale(), navigator.languages);

const languageFailed = () => meet('language-failed');

const load = (locale: Locale) =>
  loadTranslator(locale).catch((err: unknown) => {
    languageFailed();
    throw err;
  });

startTranslator(path, start).then(
  (translator) => {
    if (translator.locale !== start) languageFailed();
    if (translator.locale !== path) history.replaceState(history.state, '', startAddress(translator.locale, location.search, location.hash));
    applyDocument(translator);
    const root = document.getElementById('root');
    if (!root) throw new Error('index.html has no #root');
    ReactDOM.createRoot(root).render(
      <React.StrictMode>
        <LocaleProvider initial={translator} load={load}>
          <ErrorBoundary>
            <App runtime={runtime} />
          </ErrorBoundary>
        </LocaleProvider>
      </React.StrictMode>,
    );
  },
  (err: unknown) => {
    console.error(err);
    track('load-failed', { kind: 'locale', detail: errorLine(err) });
    document.getElementById('load-failed')?.removeAttribute('hidden');
  },
);
