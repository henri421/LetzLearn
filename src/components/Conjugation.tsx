import { useEffect, useState } from 'react';
import { validateParcours, type Unit } from '../schema/parcours';
import { answersMatch } from '../engine/normalize';
import { loadPack } from '../engine/packLoader';
import type { Pack } from '../schema/pack';

interface Props {
  lang: string;
  onExit: () => void;
}

interface ConjQuestion {
  pronoun: string;
  verb: string;
  answer: string;
}

const NB_QUESTIONS = 8;

export default function Conjugation({ lang, onExit }: Props) {
  const [questions, setQuestions] = useState<ConjQuestion[]>([]);
  const [pack, setPack] = useState<Pack | null>(null);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [answered, setAnswered] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      const res = await fetch(`${import.meta.env.BASE_URL}packs/${lang}-fr/parcours.json`);
      const parcours = validateParcours(await res.json());
      const tables = parcours.units.filter((u: Unit) => u.table);
      const qs: ConjQuestion[] = [];
      const used = new Set<string>();
      let guard = 0;
      while (qs.length < NB_QUESTIONS && guard++ < 300) {
        const unit = tables[Math.floor(Math.random() * tables.length)];
        const t = unit.table!;
        const col = 1 + Math.floor(Math.random() * (t.headers.length - 1));
        const row = Math.floor(Math.random() * t.rows.length);
        const key = `${unit.id}:${row}:${col}`;
        if (used.has(key)) continue;
        used.add(key);
        qs.push({ pronoun: t.rows[row][0], verb: t.headers[col], answer: t.rows[row][col] });
      }
      setQuestions(qs);
    })();
  }, [lang]);

  const q = questions[index];

  function submit() {
    if (!q || answered || !pack) return;
    const ok = pack ? answersMatch(input, q.answer, pack.normalization) : input.trim().toLowerCase() === q.answer.toLowerCase();
    setCorrect(ok);
    setAnswered(true);
    if (ok) setScore((s) => s + 1);
  }

  function next() {
    setAnswered(false);
    setInput('');
    if (index + 1 >= questions.length) setDone(true);
    else setIndex(index + 1);
  }

  if (done) {
    return (
      <section className="panel">
        <h2>Conjugaison terminée</h2>
        <p>Score : {score} / {questions.length}</p>
        <button className="primary" onClick={onExit}>Retour</button>
      </section>
    );
  }

  if (questions.length === 0 || !q) return <section className="panel"><p>Chargement…</p></section>;

  return (
    <section className="panel">
      <p className="progress-line">Question {index + 1} / {questions.length}</p>
      <h2 className="gloss">
        {q.pronoun} — {q.verb}
      </h2>
      <p className="info">Conjugue le verbe à la personne indiquée.</p>

      {!answered ? (
        <>
          <input
            className="answer-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && input.trim() && submit()}
            placeholder="Ta conjugaison"
          />
          <button className="primary" onClick={submit} disabled={!input.trim()}>
            Vérifier
          </button>
        </>
      ) : (
        <>
          <div className={correct ? 'feedback ok' : 'feedback ko'}>
            <p>{correct ? 'Correct !' : `La bonne réponse : ${q.answer}`}</p>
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
