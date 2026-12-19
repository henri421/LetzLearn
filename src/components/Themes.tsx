import { useEffect, useState } from 'react';
import { themePackSchema, type Theme, type DialogueNode } from '../schema/theme';
import { loadPack, audioUrl } from '../engine/packLoader';
import type { Pack } from '../schema/pack';
import { db } from '../db/database';
import { themeLevel } from '../engine/levels';
import AudioButton from './AudioButton';

interface Props {
  lang: string;
  onExit: () => void;
  initialThemeId?: string | null;
}

const BASE = import.meta.env.BASE_URL;

async function loadThemes(lang: string, sourceLang = 'fr') {
  const res = await fetch(`${BASE}packs/${lang}-${sourceLang}/themes.json`);
  if (!res.ok) throw new Error(`Thèmes introuvables (HTTP ${res.status})`);
  return themePackSchema.parse(await res.json());
}

export default function Themes({ lang, onExit, initialThemeId }: Props) {
  const [themes, setThemes] = useState<Theme[] | null>(null);
  const [pack, setPack] = useState<Pack | null>(null);
  const [selected, setSelected] = useState<Theme | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [t, p] = await Promise.all([loadThemes(lang), loadPack(lang)]);
        setThemes(t.themes);
        setPack(p);
        if (initialThemeId) {
          const found = t.themes.find((th) => th.id === initialThemeId);
          if (found) setSelected(found);
        }
        const meta = await db.meta.toArray();
        const prog: Record<string, number> = {};
        for (const m of meta) {
          if (m.key.startsWith(`theme:done:${lang}:`)) {
            prog[m.key.slice(`theme:done:${lang}:`.length)] = m.value as number;
          }
        }
        setProgress(prog);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [lang]);

  if (error) return <p className="error">{error}</p>;
  if (!themes || !pack) return <p>Chargement des thèmes…</p>;

  if (selected) {
    return (
      <ThemeDetail
        theme={selected}
        pack={pack}
        done={progress[selected.id] ?? 0}
        onBack={() => setSelected(null)}
        onDone={async () => {
          const total = selected.dialogue.nodes.length;
          await db.meta.put({ key: `theme:done:${lang}:${selected.id}`, value: total });
          setProgress((p) => ({ ...p, [selected.id]: total }));
          await db.practiceLogs.add({
            at: Date.now(),
            lang,
            lexemeId: null,
            exerciseType: `theme:${selected.id}`,
            success: true,
            elapsedMs: 0,
          });
        }}
      />
    );
  }

  return (
    <section className="panel">
      <h2>Thèmes & discussions</h2>
      <p className="info">Des mises en situation réelles pour pratiquer.</p>
      <div className="theme-list">
        {Object.entries(
          themes.reduce<Record<string, Theme[]>>((acc, t) => {
            (acc[t.category] ??= []).push(t);
            return acc;
          }, {}),
        ).map(([category, subs]) => {
          const open = openCategory === category;
          const doneCount = subs.filter((t) => (progress[t.id] ?? 0) > 0).length;
          return (
            <div key={category} className="category-block">
              <button
                className={open ? 'category-card open' : 'category-card'}
                onClick={() => setOpenCategory(open ? null : category)}
                aria-expanded={open}
              >
                <strong>{category}</strong>
                <span className="theme-progress">
                  {subs.length} sous-thèmes{doneCount > 0 ? ` · ${doneCount} joué${doneCount > 1 ? 's' : ''}` : ''}
                </span>
                <span className="chevron">{open ? '−' : '+'}</span>
              </button>
              {open && (
                <div className="subtheme-list">
                  {subs.map((t) => {
                    const total = t.dialogue.nodes.length;
                    const done = progress[t.id] ?? 0;
                    return (
                      <button key={t.id} className="theme-card" onClick={() => setSelected(t)}>
                        <span className="theme-icon">{t.title.charAt(0)}</span>
                        <span className="theme-body">
                          <strong>{t.title}<span className="level-badge">Niveau {pack ? themeLevel(pack, t.word_ids) : '—'}</span></strong>
                          <span className="theme-context">{t.context}</span>
                          <span className="theme-progress">
                            {done > 0 ? `Rejoué ${done}/${total} étapes` : `${total} étapes de dialogue`}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <button className="link" onClick={onExit}>
        Retour
      </button>
    </section>
  );
}

function ThemeDetail({
  theme,
  pack,
  done,
  onBack,
  onDone,
}: {
  theme: Theme;
  pack: Pack;
  done: number;
  onBack: () => void;
  onDone: () => void;
}) {
  const [step, setStep] = useState(0);
  const [showFr, setShowFr] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  const node: DialogueNode = theme.dialogue.nodes[step];
  const isLast = step === theme.dialogue.nodes.length - 1;
  const lexemeById = new Map(pack.lexemes.map((l) => [l.id, l]));

  function next() {
    setPicked(null);
    setShowFr(false);
    if (isLast) {
      void onDone();
      setStep(0);
    } else {
      setStep(step + 1);
    }
  }

  return (
    <section className="panel">
      <div className="dashboard-head">
        <h2>{theme.title}<span className="level-badge">Niveau {themeLevel(pack, theme.word_ids)}</span></h2>
        <button className="link" onClick={onBack}>
          Tous les thèmes
        </button>
      </div>
      <p className="info">{theme.context}</p>
      <p className="progress-line">
        Étape {step + 1} / {theme.dialogue.nodes.length} {done > 0 && `· déjà joué ${done}/${theme.dialogue.nodes.length}`}
      </p>

      <div className="dialogue-step">
        <span className="speaker">{node.speaker}</span>
        <p className="sentence lb">{node.text_lb}</p>
        {showFr ? (
          <p className="sentence fr">{node.text_fr}</p>
        ) : (
          <button className="link" onClick={() => setShowFr(true)}>
            Voir la traduction
          </button>
        )}
      </div>

      {node.choices && (
        <div className="options">
          {node.choices.map((c) => (
            <button
              key={c.text_lb}
              className={picked === c.text_lb ? 'option correct' : 'option'}
              onClick={() => setPicked(c.text_lb)}
            >
              {c.text_lb}
              {picked === c.text_lb && <span className="choice-fr"> — {c.text_fr}</span>}
            </button>
          ))}
        </div>
      )}

      <button className="primary" onClick={next}>
        {isLast ? 'Terminer le dialogue' : 'Suivant'}
      </button>

      {theme.key_phrases.length > 0 && (
        <div className="key-phrases">
          <h3>Phrases clés</h3>
          {theme.key_phrases.map((kp) => {
            const match = pack.lexemes
              .flatMap((l) => l.examples.map((e) => ({ lex: l, ex: e })))
              .find(({ ex }) => ex.text.trim().toLowerCase().includes(kp.lb.trim().toLowerCase().slice(0, 12)) && ex.audio);
            const url = match ? audioUrl(pack, match.ex.audio) : null;
            return (
              <div key={kp.lb} className="key-phrase">
                <span className="lb">{kp.lb}</span>
                <span className="fr">{kp.fr}</span>
                {url && <AudioButton url={url} label="Écouter la phrase" />}
              </div>
            );
          })}
        </div>
      )}

      {theme.word_ids.length > 0 && (
        <div className="key-phrases">
          <h3>Mots du thème</h3>
          <div className="tokens">
            {theme.word_ids.map((id) => {
              const lex = lexemeById.get(id);
              if (!lex) return null;
              const url = audioUrl(pack, lex.audio?.file ?? null);
              return (
                <span key={id} className="word-chip" title={lex.senses[0].gloss_fr}>
                  {lex.lemma}
                  {url && (
                    <button
                      className="mini-audio"
                      aria-label={`Écouter ${lex.lemma}`}
                      onClick={() => new Audio(url).play().catch(() => undefined)}
                    >
                      ▶
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
