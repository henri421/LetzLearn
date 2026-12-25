import { useEffect, useState, type ReactNode } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { computeStats, type LangStats } from '../engine/progress';
import { db } from '../db/database';
import { validateParcours } from '../schema/parcours';
import { themePackSchema } from '../schema/theme';
import { currentUnit } from '../engine/parcoursProgress';
import FicheViewer from './FicheViewer';

interface Props {
  lang: string;
  onStartSession: () => void;
  onOpenParcours: () => void;
}

interface ParcoursSummary {
  label: string;
  resumable: boolean;
}


const WIDGETS: { id: string; label: string; value?: (s: LangStats) => string; unit?: string | ((s: LangStats) => string); render?: (s: LangStats) => ReactNode }[] = [
  { id: 'objective', label: 'Objectif du jour', value: (s) => `${s.due} cartes`, unit: (s) => `≈ ${s.objectiveMinutes} min` },
  { id: 'coverage', label: 'Couverture conversation', value: (s) => `${s.coverageTier1 ?? 0} %` },
  {
    id: 'forecast',
    label: 'Prévision 7 jours',
    render: (s) => (
      <span className="forecast-bars">
        {s.forecast7.map((d, i) => (
          <span key={i} className={d.isToday ? 'fc-day today' : 'fc-day'} title={`${d.label} : ${d.count} carte(s)`}>
            <span className="fc-bar" style={{ height: `${Math.max(8, Math.min(100, d.count * 25))}%` }} />
            <span className="fc-label">{d.label}</span>
          </span>
        ))}
      </span>
    ),
  },
  { id: 'streak', label: 'Série (jours)', value: (s) => String(s.streakDays) },
  { id: 'worst', label: 'Mots les plus ratés', value: (s) => (s.worst.length > 0 ? `${s.worst[0].lemma} (×${s.worst[0].fails})` : '—') },
  { id: 'weekTime', label: 'Cette semaine', value: (s) => String(s.weekMinutes), unit: 'min' },
  { id: 'success', label: 'Taux de réussite (cible 90 %)', value: (s) => (s.successRate === null ? '—' : `${s.successRate} %`) },
  { id: 'wordOfDay', label: 'Mot du jour', value: (s) => s.wordOfTheDay ?? '—' },
  { id: 'due', label: 'Cartes dues', value: (s) => String(s.due) },
  { id: 'known', label: 'Mots connus', value: (s) => String(s.known) },
  { id: 'mastered', label: 'Mots maîtrisés', value: (s) => String(s.mastered) },
  { id: 'reviews', label: 'Révisions totales', value: (s) => String(s.totalReviews) },
];

const DEFAULT_WIDGETS = ['objective', 'coverage', 'forecast', 'streak'];

type WidgetId = string;

// Libellés des paliers de fréquence (le palier N = les N premiers mots les plus fréquents).

export default function Dashboard({ lang, onStartSession, onOpenParcours }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [stats, setStats] = useState<LangStats | null>(null);
  const [parcoursSummary, setParcoursSummary] = useState<ParcoursSummary | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [visible, setVisible] = useState<string[]>(DEFAULT_WIDGETS);
  const [ficheOpen, setFicheOpen] = useState(false);

  useEffect(() => {
    setParcoursSummary(null);
    setFicheOpen(false);
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      setStats(await computeStats(p, lang));
      const saved = await db.meta.get(`dashboard:widgets:${lang}`);
      if (saved && Array.isArray(saved.value)) {
        setVisible(saved.value as WidgetId[]);
      }
      try {
        const [parcoursRes, themesRes, meta] = await Promise.all([
          fetch(`${import.meta.env.BASE_URL}packs/${lang}-fr/parcours.json`),
          fetch(`${import.meta.env.BASE_URL}packs/${lang}-fr/themes.json`),
          db.meta.toArray(),
        ]);
        if (!parcoursRes.ok || !themesRes.ok) throw new Error('Parcours indisponible');

        const parcours = validateParcours(await parcoursRes.json());
        const themes = themePackSchema.parse(await themesRes.json()).themes;
        const doneValue = meta.find((entry) => entry.key === `parcours:done:${lang}`)?.value;
        const done = Array.isArray(doneValue)
          ? doneValue.filter((id): id is string => typeof id === 'string')
          : [];
        const themeDone: Record<string, number> = {};
        const themePrefix = `theme:done:${lang}:`;
        for (const entry of meta) {
          if (entry.key.startsWith(themePrefix) && typeof entry.value === 'number') {
            themeDone[entry.key.slice(themePrefix.length)] = entry.value;
          }
        }

        const current = currentUnit(parcours, done, themes, themeDone);
        setParcoursSummary(
          current
            ? { label: `Reprendre à l'unité ${current.index + 1} : ${current.unit.title}`, resumable: true }
            : { label: 'Parcours terminé', resumable: false },
        );
      } catch {
        setParcoursSummary({ label: 'Parcours indisponible', resumable: false });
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

  if (ficheOpen) {
    return (
      <FicheViewer
        src={`${import.meta.env.BASE_URL}fiches/index.html`}
        title="Fiches théoriques et de révision"
        onBack={() => setFicheOpen(false)}
        backLabel="Retour à l’accueil"
      />
    );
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
        <span className="parcours-text">
          <strong>Ton parcours</strong>
          <span className="parcours-subtitle">{parcoursSummary?.label ?? 'Chargement du parcours…'}</span>
        </span>
        {parcoursSummary?.resumable && <span className="unit-cta">Reprendre</span>}
      </button>

      {lang === 'lb' && (
        <button
          type="button"
          className="menu-card parcours-card"
          onClick={() => setFicheOpen(true)}
        >
          <span className="parcours-text">
            <strong>Fiches théoriques et de révision</strong>
            <span className="parcours-subtitle">Grammaire luxembourgeoise A1 à C2 — lire ou imprimer</span>
          </span>
          <span className="unit-cta">Ouvrir</span>
        </button>
      )}

      <h3 className="section-title">Cette semaine</h3>
      <div className="week-recap" role="group" aria-label="Minutes de pratique par jour cette semaine">
        <div className="week-bars">
          {stats.weekByDay.map((day, i) => (
            <div key={i} className="week-day">
              <div
                className={day.isToday ? 'week-bar today' : day.minutes === 0 ? 'week-bar empty' : 'week-bar'}
                style={{ height: `${day.minutes === 0 ? 4 : Math.min(64, 10 + day.minutes * 3)}px` }}
                role="img"
                aria-label={`Jour ${i + 1} : ${day.minutes} min`}
                title={`${day.minutes} min`}
              />
              <span className={day.isToday ? 'week-label today' : 'week-label'}>{day.label}</span>
            </div>
          ))}
        </div>
        <p className="info">{stats.weekMinutes} min cette semaine, série de {stats.streakDays} jours</p>
      </div>

      {editing && (
        <div className="widget-picker">
          {WIDGETS.map((w) => {
            const selected = visible.includes(w.id);
            return (
              <button
                key={w.id}
                type="button"
                className={selected ? 'widget-row selected' : 'widget-row'}
                onClick={() => void toggleWidget(w.id)}
              >
                <span className={selected ? 'check-circle filled' : 'check-circle'}>
                  {selected && <span className="check-mark">✓</span>}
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
              {w.render ? w.render(stats) : w.value ? w.value(stats) : null}
              {w.unit && (
                <span className="stat-unit">{typeof w.unit === 'function' ? w.unit(stats) : w.unit}</span>
              )}
            </span>
            <span className="stat-label">{w.label}</span>
          </div>
        ))}
      </div>

      {Object.entries(stats.byTier).map(([tier, s]) => {
        const n = Number(tier);
        const cumul = Object.entries(stats.byTier)
          .filter(([t]) => Number(t) <= n)
          .reduce((acc, [, v]) => acc + v.total, 0);
        return (
        <div key={tier} className="tier-row">
          <div className="tier-head">
            <span>Top {cumul} mots les plus fréquents</span>
            <span>
              {s.known}/{s.total} connus
            </span>
          </div>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${Math.round((s.known / s.total) * 100)}%` }} />
          </div>
        </div>
        );
      })}

      {message && <p className="info">{message}</p>}
    </section>
  );
}
