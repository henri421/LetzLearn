import { useEffect, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { computeStats, levelRank, type LangStats } from '../engine/progress';
import { db } from '../db/database';

interface Props {
  lang: string;
  onStartSession: () => void;
  onOpenParcours: () => void;
}

const WIDGETS = [
  { id: 'due', label: 'Cartes dues', value: (s: LangStats) => String(s.due) },
  { id: 'known', label: 'Mots connus', value: (s: LangStats) => String(s.known) },
  { id: 'mastered', label: 'Mots maîtrisés', value: (s: LangStats) => String(s.mastered) },
  { id: 'streak', label: 'Série (jours)', value: (s: LangStats) => String(s.streakDays) },
  { id: 'weekTime', label: 'Cette semaine', value: (s: LangStats) => String(s.weekMinutes), unit: 'min' },
  { id: 'reviews', label: 'Révisions totales', value: (s: LangStats) => String(s.totalReviews) },
  { id: 'success', label: 'Taux de réussite', value: (s: LangStats) => (s.successRate === null ? '—' : `${s.successRate} %`) },
] as const;

type WidgetId = (typeof WIDGETS)[number]['id'];

export default function Dashboard({ lang, onStartSession, onOpenParcours }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [stats, setStats] = useState<LangStats | null>(null);
  const [parcoursProgress, setParcoursProgress] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [visible, setVisible] = useState<WidgetId[]>(WIDGETS.map((w) => w.id));

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      setStats(await computeStats(p, lang));
      const saved = await db.meta.get(`dashboard:widgets:${lang}`);
      if (saved && Array.isArray(saved.value)) {
        setVisible(saved.value as WidgetId[]);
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
      void navigator.storage.persist().catch(() => undefined);
    }
  }, []);

  async function toggleWidget(id: WidgetId) {
    const next = visible.includes(id) ? visible.filter((w) => w !== id) : [...visible, id];
    setVisible(next);
    await db.meta.put({ key: `dashboard:widgets:${lang}`, value: next });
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

      <button className="primary" onClick={onStartSession}>
        Commencer la session ({stats.due} dues)
      </button>

      <button className="menu-card parcours-card" onClick={onOpenParcours}>
        <strong>Ton parcours</strong>
        <span>{parcoursProgress ? `Unités terminées : ${parcoursProgress}` : 'Unités ordonnées, déblocage progressif'}</span>
      </button>

      {editing && (
        <div className="widget-picker">
          {WIDGETS.map((w) => {
            const on = visible.includes(w.id);
            return (
              <button
                key={w.id}
                className={on ? 'widget-row selected' : 'widget-row'}
                onClick={() => void toggleWidget(w.id)}
                aria-pressed={on}
              >
                <span className={on ? 'check-circle filled' : 'check-circle'}>
                  {on && <span className="check-mark">✓</span>}
                </span>
                <span>{w.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="stat-grid">
        {WIDGETS.filter((w) => visible.includes(w.id)).map((w) => (
          <div key={w.id} className="stat">
            <span className="stat-value">
              {w.value(stats)}
              {'unit' in w && w.unit && <span className="stat-unit">{w.unit}</span>}
            </span>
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
    </section>
  );
}
