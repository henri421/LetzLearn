import { useEffect, useRef, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { computeStats, levelRank, type LangStats } from '../engine/progress';
import { db } from '../db/database';

interface Props {
  lang: string;
  onStartSession: () => void;
  onOpenParcours: () => void;
}

const EXPORT_MAX_BYTES = 5 * 1024 * 1024;

const WIDGETS = [
  { id: 'due', label: 'Cartes dues', value: (s: LangStats) => String(s.due) },
  { id: 'known', label: 'Mots connus', value: (s: LangStats) => String(s.known) },
  { id: 'mastered', label: 'Mots maîtrisés', value: (s: LangStats) => String(s.mastered) },
  { id: 'streak', label: 'Série (jours)', value: (s: LangStats) => String(s.streakDays) },
  { id: 'weekTime', label: 'Cette semaine', value: (s: LangStats) => `${s.weekMinutes} min` },
  { id: 'reviews', label: 'Révisions totales', value: (s: LangStats) => String(s.totalReviews) },
  { id: 'success', label: 'Taux de réussite', value: (s: LangStats) => (s.successRate === null ? '—' : `${s.successRate} %`) },
] as const;

type WidgetId = (typeof WIDGETS)[number]['id'];

export default function Dashboard({ lang, onStartSession, onOpenParcours }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [stats, setStats] = useState<LangStats | null>(null);
  const [parcoursProgress, setParcoursProgress] = useState<string | null>(null);
  const [newPerDay, setNewPerDay] = useState(10);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [visible, setVisible] = useState<WidgetId[]>(WIDGETS.map((w) => w.id));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      setStats(await computeStats(p, lang));
      const saved = await db.meta.get(`dashboard:widgets:${lang}`);
      if (saved && Array.isArray(saved.value)) {
        setVisible(saved.value as WidgetId[]);
      }
      const settings = await db.meta.get(`settings:${lang}`);
      if (settings && typeof (settings.value as { newPerDay?: number }).newPerDay === 'number') {
        setNewPerDay((settings.value as { newPerDay: number }).newPerDay);
      }
      const res = await fetch(`${import.meta.env.BASE_URL}packs/${lang}-fr/parcours.json`);
      if (res.ok) {
        const p = (await res.json()) as { units: unknown[] };
        const doneMeta = await db.meta.get(`parcours:done:${lang}`);
        const doneCount = Array.isArray(doneMeta?.value) ? (doneMeta.value as string[]).length : 0;
        setParcoursProgress(`${doneCount}/${p.units.length} unités`);
      }
    })();
  }, [lang]);

  useEffect(() => {
    if (navigator.storage?.persist) {
      void navigator.storage.persist().then((granted) => {
        if (!granted) setMessage('Stockage persistant non accordé : prévois un export régulier.');
      });
    }
  }, []);

  async function toggleWidget(id: WidgetId) {
    const next = visible.includes(id) ? visible.filter((w) => w !== id) : [...visible, id];
    setVisible(next);
    await db.meta.put({ key: `dashboard:widgets:${lang}`, value: next });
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
      if (pack) setStats(await computeStats(pack, lang));
    } catch (e) {
      setMessage(e instanceof Error ? `Import refusé : ${e.message}` : 'Import refusé.');
    }
  }

  if (!pack || !stats) return <p>Chargement du tableau de bord…</p>;

  return (
    <section className="panel dashboard">
      <div className="dashboard-head">
        <h2>{pack.name}</h2>
        <button className="link" onClick={() => setEditing((e) => !e)}>
          {editing ? 'Terminé' : 'Personnaliser'}
        </button>
      </div>

      <button className="primary pill" onClick={onStartSession}>
        Commencer la session ({stats.due} dues)
      </button>

      <button className="menu-card parcours-card" onClick={onOpenParcours}>
        <strong>Ton parcours</strong>
        <span>{parcoursProgress ? `Unités terminées : ${parcoursProgress}` : 'Unités ordonnées, déblocage progressif'}</span>
      </button>

      {editing && (
        <div className="widget-picker">
          {WIDGETS.map((w) => (
            <label key={w.id} className="widget-toggle">
              <input
                type="checkbox"
                checked={visible.includes(w.id)}
                onChange={() => void toggleWidget(w.id)}
              />
              {w.label}
            </label>
          ))}
        </div>
      )}

      <div className="stat-grid">
        {WIDGETS.filter((w) => visible.includes(w.id)).map((w) => (
          <div key={w.id} className="stat">
            <span className="stat-value">{w.value(stats)}</span>
            <span className="stat-label">{w.label}</span>
          </div>
        ))}
      </div>

      <h3 className="section-title">Niveaux (CECR)</h3>
      <p className="info">Tous les niveaux sont visibles, quel que soit ton niveau actuel.</p>
      {Object.entries(stats.byLevel)
        .sort(([a], [b]) => levelRank(a) - levelRank(b))
        .map(([level, s]) => (
          <div key={level} className="tier-row">
            <div className="tier-head">
              <span>Niveau {level}</span>
              <span>
                {s.known}/{s.total} connus
              </span>
            </div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${Math.round((s.known / s.total) * 100)}%` }} />
            </div>
          </div>
        ))}

      {Object.entries(stats.byTier).map(([tier, s]) => (
        <div key={tier} className="tier-row">
          <div className="tier-head">
            <span>Palier {tier}</span>
            <span>
              {s.known}/{s.total} connus
            </span>
          </div>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${Math.round((s.known / s.total) * 100)}%` }} />
          </div>
        </div>
      ))}

      <div className="setting-row">
        <span>Nouvelles cartes par jour</span>
        <div className="segmented">
          {[5, 10, 15, 20].map((n) => (
            <button
              key={n}
              className={newPerDay === n ? 'active' : ''}
              onClick={async () => {
                setNewPerDay(n);
                await db.meta.put({ key: `settings:${lang}`, value: { newPerDay: n } });
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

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
