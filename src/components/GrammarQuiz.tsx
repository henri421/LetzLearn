import { useEffect, useState } from 'react';
import { validateParcours } from '../schema/parcours';

interface Props {
  lang: string;
  onExit: () => void;
}

interface GQ {
  q: string;
  options: string[];
  answer: number;
  unit: string;
  cefr: string;
}

const NB = 10;

export default function GrammarQuiz({ lang, onExit }: Props) {
  const [questions, setQuestions] = useState<GQ[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}packs/${lang}-fr/parcours.json`);
      const parcours = validateParcours(await res.json());
      const all: GQ[] = [];
      for (const u of parcours.units) {
        for (const q of u.quiz ?? []) {
          all.push({ ...q, unit: u.title, cefr: u.cefr });
        }
      }
      const shuffled = [...all].sort(() => Math.random() - 0.5).slice(0, NB);
      setQuestions(shuffled);
    })();
  }, [lang]);

  const q = questions[index];

  function pick(i: number) {
    if (picked !== null || !q) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  }

  function next() {
    setPicked(null);
    if (index + 1 >= questions.length) setDone(true);
    else setIndex(index + 1);
  }

  if (done) {
    return (
      <section className="panel">
        <h2>Quiz de grammaire terminé</h2>
        <p>Score : {score} / {questions.length}</p>
        <button className="primary" onClick={onExit}>Retour</button>
      </section>
    );
  }

  if (questions.length === 0 || !q) return <section className="panel"><p>Chargement…</p></section>;

  return (
    <section className="panel">
      <p className="progress-line">
        Question {index + 1} / {questions.length} · <span className="level-badge">{q.cefr}</span>
      </p>
      <h2 className="gloss">{q.q}</h2>
      <p className="info">{q.unit}</p>
      <div className="options">
        {q.options.map((opt, i) => (
          <button
            key={i}
            className={
              picked === null
                ? 'option'
                : i === q.answer
                  ? 'option correct'
                  : picked === i
                    ? 'option wrong'
                    : 'option'
            }
            onClick={() => pick(i)}
            disabled={picked !== null}
          >
            {opt}
          </button>
        ))}
      </div>
      {picked !== null && (
        <>
          <div className={picked === q.answer ? 'feedback ok' : 'feedback ko'}>
            <p>{picked === q.answer ? 'Correct !' : `La bonne réponse : ${q.options[q.answer]}`}</p>
          </div>
          <button className="primary" onClick={next}>
            {index + 1 >= questions.length ? 'Voir le score' : 'Suivant'}
          </button>
        </>
      )}
      <button className="link" onClick={onExit}>Quitter</button>
    </section>
  );
}
