import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { db } from './db/database';
import Session from './components/Session';
import Themes from './components/Themes';
import Practice from './components/Practice';
import Parcours from './components/Parcours';
import Dashboard from './components/Dashboard';
import Options from './components/Options';
import Dictionary from './components/Dictionary';
import { dismissUpdate, fetchRemoteVersion, isNewerVersionAvailable } from './engine/version';
import { setupHistoryBackNavigation, setRootBackCallback, pushHistoryState, useBackHandler } from './engine/navigation';

const AVAILABLE_LANGS = [
  { code: 'lb', name: 'Lëtzebuergesch' },
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
] as const;

type View = 'dashboard' | 'session' | 'themes' | 'practice' | 'parcours' | 'options' | 'dictionary';

// Maximum 4 onglets en bas, outils secondaires accessibles en haut.
const TABS: { id: View; label: string }[] = [
  { id: 'dashboard', label: 'Accueil' },
  { id: 'session', label: 'Session' },
  { id: 'themes', label: 'Thèmes' },
  { id: 'practice', label: "S'entraîner" },
];

const RELOAD_FEEDBACK_MS = 450;

export default function App() {
  const [activeLang, setActiveLang] = useState<string | null>(null);
  const [view, setView] = useState<View>('dashboard');
  const [dictionaryReturnView, setDictionaryReturnView] = useState<View>('dashboard');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [showExitToast, setShowExitToast] = useState(false);
  const reloadStarted = useRef(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const dictionaryReturnViewRef = useRef(dictionaryReturnView);
  dictionaryReturnViewRef.current = dictionaryReturnView;

  // Navigation : empirer l'historique navigateur pour intercepter le bouton retour Android.
  useEffect(() => {
    setRootBackCallback(() => {
      setShowExitToast(true);
      window.setTimeout(() => setShowExitToast(false), 2000);
    });
    return setupHistoryBackNavigation();
  }, []);

  // Bouton retour matériel : ferme les overlays puis revient à l'accueil depuis les vues principales.
  useBackHandler(() => {
    if (langMenuOpen) {
      setLangMenuOpen(false);
      return true;
    }
    const v = viewRef.current;
    if (v === 'dashboard') return false;
    if (v === 'dictionary') {
      setView(dictionaryReturnViewRef.current);
    } else {
      setView('dashboard');
    }
    return true;
  }, [langMenuOpen]);

  function navigateTo(v: View) {
    if (v === viewRef.current) return;
    pushHistoryState();
    setView(v);
  }

  // Swipe horizontal entre les onglets (mobile) : gauche = suivant, droite = précédent.
  function onTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  }

  function onTouchEnd(e: TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !activeLang) return;
    const idx = TABS.findIndex((t) => t.id === view);
    if (idx === -1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const next = dx < 0 ? Math.min(idx + 1, TABS.length - 1) : Math.max(idx - 1, 0);
    if (next !== idx) navigateTo(TABS[next].id);
  }

  useEffect(() => {
    let alive = true;
    const check = async () => {
      const available = await isNewerVersionAvailable();
      if (alive && !reloadStarted.current) setUpdateAvailable(available);
    };
    void check();
    const t = setInterval(() => void check(), 60 * 60 * 1000); // toutes les heures
    const onSwUpdated = () => {
      void check();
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
    // Stockage persistant : évite que le navigateur n'efface les audios hors ligne.
    if (navigator.storage?.persist) void navigator.storage.persist();
    void db.meta.get('activeLang').then((entry) => {
      if (entry && typeof entry.value === 'string') setActiveLang(entry.value);
    });
  }, []);

  function reloadUpdate() {
    if (reloadStarted.current) return;
    reloadStarted.current = true;
    setReloading(true);
    window.setTimeout(() => window.location.reload(), RELOAD_FEEDBACK_MS);
  }

  async function selectLang(code: string) {
    setActiveLang(code);
    navigateTo('dashboard');
    await db.meta.put({ key: 'activeLang', value: code });
  }

  function toggleDictionary() {
    setLangMenuOpen(false);
    if (view === 'dictionary') {
      navigateTo(dictionaryReturnView);
      return;
    }
    setDictionaryReturnView(view);
    navigateTo('dictionary');
  }

  return (
    <main className="app" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="app-header">
        <h1>LetzLearn</h1>
        <div className="lang-select">
          <button
            className="lang-btn"
            onClick={() => setLangMenuOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={langMenuOpen}
          >
            <span className="lang-btn-label">
              {activeLang ? (AVAILABLE_LANGS.find((l) => l.code === activeLang)?.name ?? activeLang) : 'Langue'}
            </span>
            <span aria-hidden="true"> ▾</span>
          </button>
          {langMenuOpen && (
            <div className="lang-menu" role="listbox">
              {AVAILABLE_LANGS.map((l) => (
                <button
                  key={l.code}
                  role="option"
                  aria-selected={activeLang === l.code}
                  className={activeLang === l.code ? 'lang-menu-item active' : 'lang-menu-item'}
                  onClick={() => {
                    void selectLang(l.code);
                    setLangMenuOpen(false);
                  }}
                >
                  {l.name}
                </button>
              ))}
            </div>
          )}
        </div>
        {activeLang && (
          <button
            className={view === 'dictionary' ? 'gear-btn active' : 'gear-btn'}
            onClick={toggleDictionary}
            aria-label="Ouvrir le dictionnaire"
            aria-pressed={view === 'dictionary'}
            title="Rechercher un mot ou un verbe"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
          </button>
        )}
        <button
          className="gear-btn"
          onClick={() => navigateTo(view === 'options' ? 'dashboard' : 'options')}
          aria-label="Paramètres"
          title="Paramètres"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </header>

      {!activeLang && <p className="tagline">Choisis une langue pour commencer.</p>}

      {updateAvailable && (
        <div className="update-banner">
          <span role="status" aria-live="polite">
            {reloading ? 'Installation de la nouvelle version…' : 'Nouvelle version disponible.'}
          </span>
          <button
            className="update-reload"
            onClick={reloadUpdate}
            disabled={reloading}
            aria-busy={reloading}
          >
            {reloading && <span className="update-spinner" aria-hidden="true" />}
            {reloading ? 'Chargement…' : 'Recharger'}
          </button>
          {!reloading && (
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
          )}
        </div>
      )}

      {activeLang && view === 'dashboard' && (
        <Dashboard lang={activeLang} onStartSession={() => navigateTo('session')} onOpenParcours={() => navigateTo('parcours')} />
      )}
      {activeLang && view === 'session' && <Session lang={activeLang} onExit={() => navigateTo('dashboard')} />}
      {activeLang && view === 'themes' && (
        <Themes
          lang={activeLang}
          initialThemeId={themeFromParcours}
          onExit={() => {
            setThemeFromParcours(null);
            navigateTo('dashboard');
          }}
        />
      )}
      {activeLang && view === 'practice' && <Practice lang={activeLang} onExit={() => navigateTo('dashboard')} />}
      {activeLang && view === 'options' && <Options lang={activeLang} />}
      {activeLang && view === 'dictionary' && (
        <Dictionary lang={activeLang} onExit={() => navigateTo(dictionaryReturnView)} />
      )}
      {activeLang && view === 'parcours' && (
        <Parcours
          lang={activeLang}
          onBack={() => navigateTo('dashboard')}
          onOpenTheme={(id) => {
            setThemeFromParcours(id);
            navigateTo('themes');
          }}
        />
      )}

      {activeLang && (
        <nav className="tabbar">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={view === t.id ? 'tab active' : 'tab'}
              onClick={() => navigateTo(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      )}

      {showExitToast && (
        <div className="exit-toast" role="status" aria-live="polite">
          Appuie à nouveau pour quitter
        </div>
      )}
    </main>
  );
}
