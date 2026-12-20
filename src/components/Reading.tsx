import { useEffect, useState } from 'react';
import { z } from 'zod';

interface Props {
  lang: string;
  onExit: () => void;
}

const textSchema = z.object({
  id: z.string(),
  cefr: z.string(),
  title: z.string(),
  lb: z.string(),
  fr: z.string(),
  questions: z.array(
    z.object({ q: z.string(), options: z.array(z.string()), answer: z.number() }),
  ),
});

const packSchema = z.object({ texts: z.array(textSchema) });

type Text = z.infer<typeof textSchema>;

export default function Reading({ lang, onExit }: Props) {
  const [texts, setTexts] = useState<Text[]>([]);
  const [current, setCurrent] = useState(0);
  const [showFr, setShowFr] = useState(false);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}packs/${lang}-fr/texts.json`);
      if (res.ok) setTexts(packSchema.parse(await res.json()).texts);
    })();
  }, [lang]);

  if (texts.length === 0) return <section className="panel"><p>Chargement…</p></section>;
  const t = texts[current];
  const allAnswered = t.questions.every((_, i) => i in picked);

  function next() {
    setPicked({});
    setShowFr(false);
    if (current + 1 >= texts.length) setDone(true);
    else setCurrent(current + 1);
  }

  if (done) {
    return (
      <section className="panel">
        <h2>Lecture terminée</h2>
        <button className="primary" onClick={onExit}>Retour</button>
      </section>
    );
  }

  return (
    <section className="panel">
      <p className="progress-line">
        Texte {current + 1} / {texts.length} · <span className="level-badge">{t.cefr}</span>
      </p>
      <h2>{t.title}</h2>
      <p className="example-line">{t.lb}</p>
      <button className="link" onClick={() => setShowFr((v) => !v)}>
        {showFr ? 'Cacher la traduction' : 'Voir la traduction FR'}
      </button>
      {showFr && <p className="info">{t.fr}</p>}

      {t.questions.map((q, i) => (
        <div key={i} style={{ marginTop: '1rem' }}>
          <p><strong>{q.q}</strong></p>
          <div className="options">
            {q.options.map((opt, j) => (
              <button
                key={j}
                className={
                  !(i in picked)
                    ? 'option'
                    : j === q.answer
                      ? 'option correct'
                      : picked[i] === j
                        ? 'option wrong'
                        : 'option'
                }
                disabled={i in picked}
                onClick={() => setPicked((p) => ({ ...p, [i]: j }))}
              >
                {opt}
              </button>
            ))}
          </div>
          {i in picked && picked[i] !== q.answer && (
            <p className="feedback ko">Bonne réponse : {q.options[q.answer]}</p>
          )}
        </div>
      ))}

      {allAnswered && (
        <button className="primary" onClick={next}>
          {current + 1 >= texts.length ? 'Terminer' : 'Texte suivant'}
        </button>
      )}
      <button className="link" onClick={onExit}>Quitter</button>
    </section>
  );
}
