import { useEffect, useRef, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { computeStats, type LangStats } from '../engine/progress';
import { db } from '../db/database';
import { loadSettings, saveSettings, type SessionSettings } from '../engine/settings';
import { validateParcours } from '../schema/parcours';
import { themePackSchema } from '../schema/theme';
import { currentUnit } from '../engine/parcoursProgress';

interface Props {
  lang: string;
  onStartSession: () => void;
  onOpenParcours: () => void;
}

interface ParcoursSummary {
  label: string;
  resumable: boolean;
}

const EXPORT_MAX_BYTES = 5 * 1024 * 1024;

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

// Libellés des paliers de fréquence (le palier N = les N premiers mots les plus fréquents).
const TIER_LABELS: Record<number, number> = { 1: 100, 2: 250, 3: 500, 4: 1000 };

export default function Dashboard({ lang, onStartSession, onOpenParcours }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [stats, setStats] = useState<LangStats | null>(null);
  const [parcoursSummary, setParcoursSummary] = useState<ParcoursSummary | null>(null);
  const [sessionSettings, setSessionSettings] = useState<SessionSettings | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [visible, setVisible] = useState<WidgetId[]>(WIDGETS.map((w) => w.id));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setParcoursSummary(null);
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      setStats(await computeStats(p, lang));
      const saved = await db.meta.get(`dashboard:widgets:${lang}`);
      if (saved && Array.isArray(saved.value)) {
        setVisible(saved.value as WidgetId[]);
      }
      setSessionSettings(await loadSettings(lang));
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

  async function updateSettings(patch: Partial<SessionSettings>) {
    if (!sessionSettings) return;
    const next = { ...sessionSettings, ...patch };
    setSessionSettings(next);
    await saveSettings(lang, patch);
  }

  const [offlineProgress, setOfflineProgress] = useState<string | null>(null);

  // M1 : précharger tous les audios du palier 1 dans le cache (usage hors ligne).
  async function downloadOffline() {
    if (!pack || !('caches' in window)) return;
    setOfflineProgress('Préparation…');
    const urls = new Set<string>();
    for (const l of pack.lexemes.filter((l) => l.tier === 1)) {
      if (l.audio?.file) urls.add(`${import.meta.env.BASE_URL}packs/${pack.lang}-${pack.source_lang}/audio/${l.audio.file}`);
      for (const ex of l.examples) if (ex.audio) urls.add(`${import.meta.env.BASE_URL}packs/${pack.lang}-${pack.source_lang}/audio/${ex.audio}`);
    }
    const cache = await caches.open('letzlearn-audio');
    const list = [...urls];
    let done = 0;
    for (const u of list) {
      const hit = await cache.match(u);
      if (!hit) {
        await fetch(u).then((r) => cache.put(u, r)).catch(() => undefined);
      }
      done += 1;
      if (done % 25 === 0) setOfflineProgress(`${done}/${list.length} audios`);
    }
    setOfflineProgress(`${done}/${list.length} audios en cache — palier 1 hors ligne ✓`);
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
      if (!window.confirm('Importer ce fichier ? Tes données actuelles seront remplacées.')) {
        setMessage('Import annulé.');
        return;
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
              {w.value(stats)}
              {'unit' in w && w.unit && <span className="stat-unit">{w.unit}</span>}
            </span>
            <span className="stat-label">{w.label}</span>
          </div>
        ))}
      </div>

      {Object.entries(stats.byTier).map(([tier, s]) => (
        <div key={tier} className="tier-row">
          <div className="tier-head">
            <span>Top {TIER_LABELS[Number(tier)] ?? Number(tier) * 100} mots</span>
            <span>
              {s.known}/{s.total} connus
            </span>
          </div>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${Math.round((s.known / s.total) * 100)}%` }} />
          </div>
        </div>
      ))}

      {sessionSettings && (
        <div className="settings-panel">
          <h3 className="section-title">Révision</h3>
          <div className="setting-row">
            <span>Nouvelles cartes / jour</span>
            <div className="segmented">
              {[5, 10, 15, 20].map((n) => (
                <button
                  key={n}
                  className={sessionSettings.newPerDay === n ? 'active' : ''}
                  onClick={() => void updateSettings({ newPerDay: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <span>Carte ratée revient après (min)</span>
            <div className="segmented">
              {[1, 5, 10, 30].map((n) => (
                <button
                  key={n}
                  className={sessionSettings.againDelayMin === n ? 'active' : ''}
                  onClick={() => void updateSettings({ againDelayMin: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <span>Durée max de session (min)</span>
            <div className="segmented">
              {[5, 10, 15, 30].map((n) => (
                <button
                  key={n}
                  className={sessionSettings.maxMinutes === n ? 'active' : ''}
                  onClick={() => void updateSettings({ maxMinutes: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="io-row">
        <button onClick={() => void downloadOffline()}>Télécharger le palier 1 hors ligne</button>
      </div>
      {offlineProgress && <p className="info">{offlineProgress}</p>}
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
