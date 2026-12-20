import { useEffect, useState } from 'react';
import { validateParcours, type Parcours, type Unit } from '../schema/parcours';
import { themePackSchema, type Theme } from '../schema/theme';
import { db } from '../db/database';

interface Props {
  lang: string;
  onBack: () => void;
  onOpenTheme: (themeId: string) => void;
}

const BASE = import.meta.env.BASE_URL;

export default function Parcours({ lang, onBack, onOpenTheme }: Props) {
  const [parcours, setParcours] = useState<Parcours | null>(null);
  const [themes, setThemes] = useState<Theme[] | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [themeDone, setThemeDone] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<Unit | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [pRes, tRes] = await Promise.all([
          fetch(`${BASE}packs/${lang}-fr/parcours.json`),
          fetch(`${BASE}packs/${lang}-fr/themes.json`),
        ]);
        setParcours(validateParcours(await pRes.json()));
        setThemes(themePackSchema.parse(await tRes.json()).themes);
        const meta = await db.meta.toArray();
        setDone((meta.find((m) => m.key === `parcours:done:${lang}`)?.value as string[]) ?? []);
        const td: Record<string, number> = {};
        for (const m of meta) {
          if (m.key.startsWith(`theme:done:${lang}:`)) {
            td[m.key.slice(`theme:done:${lang}:`.length)] = m.value as number;
          }
        }
        setThemeDone(td);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [lang]);

  if (error) return <p className="error">{error}</p>;
  if (!parcours || !themes) return <p>Chargement du parcours…</p>;

  function isUnitDone(u: Unit): boolean {
    if (done.includes(u.id)) return true;
    if (u.kind === 'themes' && u.theme_category && themes) {
      const subs = themes.filter((t) => t.category === u.theme_category);
      return subs.length > 0 && subs.every((t) => (themeDone[t.id] ?? 0) > 0);
    }
    return false;
  }

  async function markDone(u: Unit) {
    const next = [...done, u.id];
    setDone(next);
    await db.meta.put({ key: `parcours:done:${lang}`, value: next });
    setSelected(null);
  }

  const firstUndone = parcours.units.findIndex((u) => !isUnitDone(u));
  const completedCount = parcours.units.filter(isUnitDone).length;

  if (selected) {
    return (
      <section className="panel">
        <div className="dashboard-head">
          <h2>{selected.title}</h2>
          <button className="link" onClick={() => setSelected(null)}>
            Toutes les unités
          </button>
        </div>
        <p className="info">{selected.subtitle}</p>

        {selected.kind === 'lesson' &&
          selected.points?.map((p) => <p key={p} className="lesson-point">{p}</p>)}

        {selected.kind === 'themes' && (
          <div className="theme-list">
            {themes
              .filter((t) => t.category === selected.theme_category)
              .map((t) => (
                <button key={t.id} className="theme-card" onClick={() => onOpenTheme(t.id)}>
                  <strong>{t.title}</strong>
                  <span className="theme-progress">
                    {(themeDone[t.id] ?? 0) > 0 ? 'Dialogue joué' : `${t.dialogue.nodes.length} étapes`}
                  </span>
                </button>
              ))}
          </div>
        )}

        {!isUnitDone(selected) && (
          <button className="primary" onClick={() => void markDone(selected)}>
            Marquer comme fait
          </button>
        )}
        {isUnitDone(selected) && <p className="info">Unité terminée ✓</p>}
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="dashboard-head">
        <h2>Ton parcours</h2>
        <span className="theme-progress">
          {completedCount}/{parcours.units.length} unités
        </span>
      </div>
      <div className="bar">
        <div
          className="bar-fill"
          style={{ width: `${Math.round((completedCount / parcours.units.length) * 100)}%` }}
        />
      </div>
      <div className="theme-list">
        {parcours.units.map((u, i) => {
          const uDone = isUnitDone(u);
          const locked = i > firstUndone;
          return (
            <button
              key={u.id}
              className={uDone ? 'unit-card done' : locked ? 'unit-card locked' : 'unit-card current'}
              disabled={locked}
              onClick={() => setSelected(u)}
            >
              <span className="unit-state">{uDone ? '✓' : locked ? '🔒' : `${i + 1}`}</span>
              <span className="unit-body">
                <strong>{u.title}<span className="level-badge">{u.cefr}</span></strong>
                <span className="theme-context">{u.subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>
      <button className="link" onClick={onBack}>
        Retour
      </button>
    </section>
  );
}
