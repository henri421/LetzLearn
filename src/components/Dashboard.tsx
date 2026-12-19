import { useEffect, useRef, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { computeStats, type LangStats } from '../engine/progress';
import { db } from '../db/database';

interface Props {
  lang: string;
  onStartSession: () => void;
}

const EXPORT_MAX_BYTES = 5 * 1024 * 1024;

export default function Dashboard({ lang, onStartSession }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [stats, setStats] = useState<LangStats | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      setStats(await computeStats(p, lang));
    })();
  }, [lang]);

  useEffect(() => {
    // Persistance iOS : demander un stockage persistant (accordé selon heuristiques WebKit).
    if (navigator.storage?.persist) {
      void navigator.storage.persist().then((granted) => {
        if (!granted) setMessage('Stockage persistant non accordé : prévois un export régulier.');
      });
    }
  }, []);

  async function refresh() {
    if (!pack) return;
    setStats(await computeStats(pack, lang));
  }

  async function exportJson() {
    const data = {
      exportedAt: new Date().toISOString(),
      cards: await db.cards.toArray(),
      reviewLogs: await db.reviewLogs.toArray(),
      practiceLogs: await db.practiceLogs.toArray(),
      meta: await db.meta.toArray(),
    };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `letzlearn-export-${lang}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Export JSON téléchargé.');
  }

  async function importJson(file: File) {
    try {
      if (file.size > EXPORT_MAX_BYTES) throw new Error('Fichier trop volumineux (max 5 Mo).');
      const data = JSON.parse(await file.text()) as Record<string, unknown>;
      if (!data || typeof data !== 'object' || !Array.isArray(data.cards)) {
        throw new Error('Format non reconnu.');
      }
      await db.transaction('rw', db.cards, db.reviewLogs, db.practiceLogs, db.meta, async () => {
        await db.cards.clear();
        await db.reviewLogs.clear();
        await db.practiceLogs.clear();
        await db.meta.clear();
        await db.cards.bulkPut(data.cards as never[]);
        await db.reviewLogs.bulkPut((data.reviewLogs as never[]) ?? []);
        await db.practiceLogs.bulkPut((data.practiceLogs as never[]) ?? []);
        await db.meta.bulkPut((data.meta as never[]) ?? []);
      });
      setMessage('Import réussi.');
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? `Import refusé : ${e.message}` : 'Import refusé.');
    }
  }

  if (!pack || !stats) return <p>Chargement du tableau de bord…</p>;

  return (
    <section className="panel dashboard">
      <h2>{pack.name}</h2>
      <button className="primary pill" onClick={onStartSession}>
        Commencer la session ({stats.due} dues)
      </button>
      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value">{stats.due}</span>
          <span className="stat-label">cartes dues</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.known}</span>
          <span className="stat-label">mots connus</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.mastered}</span>
          <span className="stat-label">mots maîtrisés</span>
        </div>
        <div className="stat">
          <span className="stat-value">{pack.lexemes.length}</span>
          <span className="stat-label">mots du paquet</span>
        </div>
      </div>

      {Object.entries(stats.byTier).map(([tier, s]) => (
        <div key={tier} className="tier-row">
          <span>Palier {tier}</span>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${Math.round((s.known / s.total) * 100)}%` }} />
          </div>
          <span>
            {s.known}/{s.total} connus
          </span>
        </div>
      ))}

      <div className="io-row">
        <button onClick={() => void exportJson()}>Exporter mes données (JSON)</button>
        <button onClick={() => fileRef.current?.click()}>Importer un JSON</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importJson(f);
            e.target.value = '';
          }}
        />
      </div>
      {message && <p className="info">{message}</p>}
    </section>
  );
}
