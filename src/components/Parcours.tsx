import { useEffect, useState } from 'react';
import { validateParcours, type Parcours, type Unit } from '../schema/parcours';
import { themePackSchema, type Theme } from '../schema/theme';
import { db } from '../db/database';
import { currentUnit, isUnitDone } from '../engine/parcoursProgress';
import FicheViewer from './FicheViewer';

interface Props {
  lang: string;
  onBack: () => void;
  onOpenTheme: (themeId: string) => void;
}

const BASE = import.meta.env.BASE_URL;

const FICHES = [
  { href: 'a1-articles-genre.html', title: 'Articles et genre', cefr: 'A1', resume: 'de / d’ / en, règle de l’Eifel' },
  { href: 'a1-pluriels.html', title: 'Les pluriels des noms', cefr: 'A1', resume: '-en, -er + umlaut, inchangés' },
  { href: 'a1-sinn-hunn.html', title: 'sinn et hunn', cefr: 'A1', resume: 'être et avoir' },
  { href: 'a1-present.html', title: 'Le présent régulier', cefr: 'A1', resume: 'terminaisons, -t intercalé' },
  { href: 'a1-questions.html', title: 'Poser des questions', cefr: 'A1', resume: 'wéi, wou, wéini + inversion' },
  { href: 'a1-negation.html', title: 'La négation', cefr: 'A1', resume: 'net, keen' },
  { href: 'a2-parfait.html', title: 'Le passé composé (Perfekt)', cefr: 'A2', resume: 'hunn + participe, particules' },
  { href: 'a2-modaux.html', title: 'Les verbes modaux', cefr: 'A2', resume: 'kënnen, wëllen, mussen… infinitif en fin' },
  { href: 'a2-pronoms.html', title: 'Les pronoms personnels', cefr: 'A2', resume: 'sujet, accusatif, datif' },
  { href: 'b1-conditionnel.html', title: 'Le conditionnel (Konjunktiv II)', cefr: 'B1', resume: 'wier, hätt, kéint, wëllt' },
  { href: 'b1-subjonctif.html', title: 'Le subjonctif avec wann', cefr: 'B1', resume: 'irréel : géif … + infinitif' },
  { href: 'b1-discours-indirect.html', title: 'Le discours indirect', cefr: 'B1', resume: 'dass / ob + verbe en fin' },
  { href: 'b1-relatives.html', title: 'Les pronoms relatifs', cefr: 'B1', resume: 'dee/déi/datt, mat deem…' },
  { href: 'b1-reflechis.html', title: 'Les verbes réfléchis', cefr: 'B1', resume: 'sech freeën, sech undoen' },
  { href: 'b2-comparatif.html', title: 'Comparatif et superlatif', cefr: 'B2', resume: 'méi…ewéi, am…sten' },
  { href: 'b2-plus-que-parfait.html', title: 'Le plus-que-parfait', cefr: 'B2', resume: 'hat + participe' },
  { href: 'b2-passif.html', title: 'La voix passive', cefr: 'B2', resume: 'ginn + participe, vun' },
  { href: 'b2-connecteurs.html', title: 'Les connecteurs logiques', cefr: 'B2', resume: 'well, dofir, obwuel, awer' },
  { href: 'c1-registres.html', title: 'Les registres de langue', cefr: 'C1', resume: 'soutenu / neutre / familier' },
  { href: 'c1-nominalisations.html', title: 'Nominalisations', cefr: 'C1', resume: 'verbe → nom' },
  { href: 'c1-connecteurs-avances.html', title: 'Connecteurs avancés', cefr: 'C1', resume: 'néngemoluer, wat…ugeet' },
  { href: 'c1-passif-avance.html', title: 'Passif avancé', cefr: 'C1', resume: 'ginn vs sinn + participe' },
  { href: 'c2-idiomes.html', title: 'Idiomes et expressions', cefr: 'C2', resume: 'expressions imagées' },
  { href: 'c2-proverbes.html', title: 'Proverbes luxembourgeois', cefr: 'C2', resume: 'sagesses populaires' },
  { href: 'c2-style-soutenu.html', title: 'Style soutenu administratif', cefr: 'C2', resume: 'formules de lettre' },
  { href: 'c2-nuances.html', title: 'Nuances fines de sens', cefr: 'C2', resume: 'schonn / eréischt' },
];

const UNIT_FICHES: Record<string, string> = {
  'u3-sinn-hunn': 'a1-sinn-hunn.html',
  'u4-present': 'a1-present.html',
  'u5-questions': 'a1-questions.html',
  'u6-articles': 'a1-articles-genre.html',
  'u8-modaux': 'a2-modaux.html',
  'u14-pronoms': 'a2-pronoms.html',
  'u15-perfekt': 'a2-parfait.html',
  'u16-negation': 'a1-negation.html',
  'u17-conditionnel': 'b1-conditionnel.html',
  'u18-subjonctif': 'b1-subjonctif.html',
  'u19-discours-indirect': 'b1-discours-indirect.html',
  'u20-relatives': 'b1-relatives.html',
  'u21-reflechis': 'b1-reflechis.html',
  'u22-comparatif': 'b2-comparatif.html',
  'u23-plus-que-parfait': 'b2-plus-que-parfait.html',
  'u24-connecteurs': 'b2-connecteurs.html',
  'u25-passif': 'b2-passif.html',
  'u27-registres': 'c1-registres.html',
  'u28-nominalisations': 'c1-nominalisations.html',
  'u30-connecteurs-avances': 'c1-connecteurs-avances.html',
  'u31-passif-avance': 'c1-passif-avance.html',
  'u33-idiomes': 'c2-idiomes.html',
  'u34-proverbes': 'c2-proverbes.html',
  'u35-style-soutenu': 'c2-style-soutenu.html',
  'u36-nuances': 'c2-nuances.html',
};

export default function Parcours({ lang, onBack, onOpenTheme }: Props) {
  const [parcours, setParcours] = useState<Parcours | null>(null);
  const [themes, setThemes] = useState<Theme[] | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [themeDone, setThemeDone] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<Unit | null>(null);
  const [ficheOpen, setFicheOpen] = useState<{ src: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFicheOpen(null);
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

  async function markDone(u: Unit) {
    const next = [...done, u.id];
    setDone(next);
    await db.meta.put({ key: `parcours:done:${lang}`, value: next });
    setSelected(null);
  }

  const current = currentUnit(parcours, done, themes, themeDone);
  const firstUndone = current?.index ?? parcours.units.length;
  const completedCount = parcours.units.filter((unit) => isUnitDone(unit, done, themes, themeDone)).length;

  if (ficheOpen) {
    return (
      <FicheViewer
        src={ficheOpen.src}
        title={ficheOpen.title}
        onBack={() => setFicheOpen(null)}
        backLabel={selected ? 'Retour à la leçon' : 'Retour au parcours'}
      />
    );
  }

  if (selected) {
    const fiche = lang === 'lb'
      ? FICHES.find((f) => f.href === UNIT_FICHES[selected.id])
      : undefined;
    return (
      <section className="panel">
        <div className="dashboard-head">
          <h2>{selected.title}</h2>
          <button className="link" onClick={() => setSelected(null)}>
            Toutes les unités
          </button>
        </div>
        <p className="info">{selected.subtitle}</p>

        {lang === 'lb' && selected.kind === 'lesson' && (
          <button
            type="button"
            className="menu-card parcours-card"
            onClick={() => setFicheOpen({
              src: fiche ? `${BASE}fiches/${fiche.href}` : `${BASE}fiches/index.html`,
              title: fiche ? `Fiche : ${fiche.title}` : 'Fiches théoriques et de révision',
            })}
          >
            <span className="parcours-text">
              <strong>{fiche ? `Fiche : ${fiche.title}` : 'Fiches théoriques et de révision'}</strong>
              <span className="parcours-subtitle">À lire directement, sans faire les exercices</span>
            </span>
            <span className="unit-cta">Lire</span>
          </button>
        )}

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

        {!isUnitDone(selected, done, themes, themeDone) && (
          <button className="primary" onClick={() => void markDone(selected)}>
            Marquer comme fait
          </button>
        )}
        {isUnitDone(selected, done, themes, themeDone) && <p className="info">Unité terminée ✓</p>}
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
          const uDone = isUnitDone(u, done, themes, themeDone);
          return (
            <button
              key={u.id}
              className={uDone ? 'unit-card done' : i === firstUndone ? 'unit-card current' : 'unit-card'}
              onClick={() => setSelected(u)}
            >
              <span className="unit-state">{uDone ? '✓' : `${i + 1}`}</span>
              <span className="unit-body">
                <strong>{u.title}</strong>
                <span className="theme-context">{u.subtitle}</span>
              </span>
              <span className="level-badge">{u.cefr}</span>
            </button>
          );
        })}
      </div>
      {lang === 'lb' && (
        <>
          <h3 className="section-title">Fiches théoriques et de révision</h3>
          <p className="info">Ouvre une fiche pour la lire dans l’application ou l’imprimer en PDF.</p>
          <div className="theme-list">
            {FICHES.map((f) => (
              <button
                type="button"
                key={f.href}
                className="unit-card"
                onClick={() => setFicheOpen({ src: `${BASE}fiches/${f.href}`, title: f.title })}
              >
                <span className="unit-state" aria-hidden="true">→</span>
                <span className="unit-body">
                  <strong>{f.title}</strong>
                  <span className="theme-context">{f.resume}</span>
                </span>
                <span className="level-badge">{f.cefr}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <button className="link" onClick={onBack}>
        Retour
      </button>
    </section>
  );
}
