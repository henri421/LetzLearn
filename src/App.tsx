import { useEffect, useState } from 'react';
import { db } from './db/database';
import Session from './components/Session';
import Themes from './components/Themes';
import Practice from './components/Practice';
import Parcours from './components/Parcours';
import Dashboard from './components/Dashboard';
import Options from './components/Options';

const AVAILABLE_LANGS = [{ code: 'lb', name: 'Lëtzebuergesch' }] as const;

type View = 'dashboard' | 'session' | 'themes' | 'practice' | 'parcours' | 'options';

// Maximum 4 onglets en bas, options limitées en haut (sélecteur de langue uniquement).
const TABS: { id: View; label: string }[] = [
  { id: 'dashboard', label: 'Accueil' },
  { id: 'session', label: 'Session' },
  { id: 'themes', label: 'Thèmes' },
  { id: 'practice', label: "S'entraîner" },
];

export default function App() {
  const [activeLang, setActiveLang] = useState<string | null>(null);
  const [view, setView] = useState<View>('dashboard');
  const [themeFromParcours, setThemeFromParcours] = useState<string | null>(null);

  useEffect(() => {
    void db.meta.get('activeLang').then((entry) => {
      if (entry && typeof entry.value === 'string') setActiveLang(entry.value);
    });
  }, []);

  async function selectLang(code: string) {
    setActiveLang(code);
    await db.meta.put({ key: 'activeLang', value: code });
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>LetzLearn</h1>
        <div className="header-actions">
        <div className="lang-list">
          {AVAILABLE_LANGS.map((l) => (
            <button
              key={l.code}
              className={activeLang === l.code ? 'lang-chip active' : 'lang-chip'}
              onClick={() => void selectLang(l.code)}
            >
              {l.name}
            </button>
          ))}
        </div>
        <button
          className="gear-btn"
          onClick={() => setView(view === 'options' ? 'dashboard' : 'options')}
          aria-label="Options"
          title="Options"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
        </div>
      </header>

      {!activeLang && <p className="tagline">Choisis une langue pour commencer.</p>}

      {activeLang && view === 'dashboard' && (
        <Dashboard lang={activeLang} onStartSession={() => setView('session')} onOpenParcours={() => setView('parcours')} />
      )}
      {activeLang && view === 'session' && <Session lang={activeLang} onExit={() => setView('dashboard')} />}
      {activeLang && view === 'themes' && (
        <Themes
          lang={activeLang}
          initialThemeId={themeFromParcours}
          onExit={() => {
            setThemeFromParcours(null);
            setView('dashboard');
          }}
        />
      )}
      {activeLang && view === 'practice' && <Practice lang={activeLang} onExit={() => setView('dashboard')} />}
      {activeLang && view === 'options' && <Options lang={activeLang} />}
      {activeLang && view === 'parcours' && (
        <Parcours
          lang={activeLang}
          onBack={() => setView('dashboard')}
          onOpenTheme={(id) => {
            setThemeFromParcours(id);
            setView('themes');
          }}
        />
      )}

      {activeLang && (
        <nav className="tabbar">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={view === t.id ? 'tab active' : 'tab'}
              onClick={() => setView(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      )}
    </main>
  );
}
