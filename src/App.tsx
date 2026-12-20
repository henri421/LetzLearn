import { useEffect, useState } from 'react';
import { db } from './db/database';
import Session from './components/Session';
import Themes from './components/Themes';
import Practice from './components/Practice';
import Parcours from './components/Parcours';
import Dashboard from './components/Dashboard';
import { dismissUpdate, fetchRemoteVersion, isNewerVersionAvailable } from './engine/version';

const AVAILABLE_LANGS = [{ code: 'lb', name: 'Lëtzebuergesch' }] as const;

type View = 'dashboard' | 'session' | 'themes' | 'practice' | 'parcours';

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
