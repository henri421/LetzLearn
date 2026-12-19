import { useEffect, useState } from 'react';
import { db } from './db/database';

const AVAILABLE_LANGS = [{ code: 'lb', name: 'Lëtzebuergesch' }] as const;

export default function App() {
  const [activeLang, setActiveLang] = useState<string | null>(null);
  const [dueCount, setDueCount] = useState<number>(0);

  useEffect(() => {
    void db.meta.get('activeLang').then((entry) => {
      if (entry && typeof entry.value === 'string') setActiveLang(entry.value);
    });
  }, []);

  useEffect(() => {
    if (!activeLang) return;
    const now = Date.now();
    void db.cards
      .where('lang')
      .equals(activeLang)
      .and((c) => c.due <= now)
      .count()
      .then(setDueCount);
  }, [activeLang]);

  async function selectLang(code: string) {
    setActiveLang(code);
    await db.meta.put({ key: 'activeLang', value: code });
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>LetzLearn</h1>
        <p className="tagline">Apprends les langues, hors ligne.</p>
      </header>

      <section className="lang-picker">
        <h2>Langue</h2>
        <div className="lang-list">
          {AVAILABLE_LANGS.map((l) => (
            <button
              key={l.code}
              className={activeLang === l.code ? 'lang-card active' : 'lang-card'}
              onClick={() => void selectLang(l.code)}
            >
              {l.name}
            </button>
          ))}
        </div>
      </section>

      {activeLang && (
        <section className="session">
          <p>
            {dueCount > 0
              ? `${dueCount} carte${dueCount > 1 ? 's' : ''} à revoir aujourd'hui.`
              : 'Aucune carte à revoir pour le moment.'}
          </p>
          <button className="primary" disabled={dueCount === 0}>
            Commencer la session
          </button>
        </section>
      )}
    </main>
  );
}
