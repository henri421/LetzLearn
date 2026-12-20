import { useEffect, useState } from 'react';
import { db } from './db/database';
import Session from './components/Session';
import Themes from './components/Themes';
import Practice from './components/Practice';
import Parcours from './components/Parcours';
import Dashboard from './components/Dashboard';
import Options from './components/Options';
import { dismissUpdate, fetchRemoteVersion, isNewerVersionAvailable } from './engine/version';

const AVAILABLE_LANGS = [
  { code: 'lb', name: 'Lëtzebuergesch' },
  { code: 'en', name: 'English' },
] as const;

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
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      if (await isNewerVersionAvailable()) {
        if (alive) setUpdateAvailable(true);
      }
    };
    void check();
    const t = setInterval(check, 60 * 60 * 1000); // toutes les heures
    const onSwUpdated = () => {
      if (alive) setUpdateAvailable(true);
    };
    window.addEventListener('sw-updated', onSwUpdated);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener('sw-updated', onSwUpdated);
    };
  }, []);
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
        <button
          className="gear-btn"
          onClick={() => setView(view === 'options' ? 'dashboard' : 'options')}
          aria-label="Paramètres"
          title="Paramètres"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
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
      </header>

      {!activeLang && <p className="tagline">Choisis une langue pour commencer.</p>}

      {updateAvailable && (
        <div className="update-banner">
          <span>Nouvelle version disponible.</span>
          <button onClick={() => location.reload()}>Recharger</button>
          <button
            className="link"
            onClick={async () => {
              const v = await fetchRemoteVersion();
              if (v) await dismissUpdate(v.id);
              setUpdateAvailable(false);
            }}
          >
            Plus tard
          </button>
        </div>
      )}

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
