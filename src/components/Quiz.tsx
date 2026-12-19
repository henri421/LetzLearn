import { useEffect, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack, audioUrl } from '../engine/packLoader';
import { makeQuizQuestion, type QuizQuestion } from '../engine/exercises';
import { db } from '../db/database';
import { lexemeLevel } from '../engine/levels';

interface Props {
  lang: string;
  onExit: () => void;
}

const NB_QUESTIONS = 10;

export default function Quiz({ lang, onExit }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      const withExamples = p.lexemes;
      const qs: QuizQuestion[] = [];
      const used = new Set<string>();
      let guard = 0;
      while (qs.length < NB_QUESTIONS && guard++ < 200) {
        const lex = withExamples[Math.floor(Math.random() * withExamples.length)];
        if (used.has(lex.id)) continue;
        used.add(lex.id);
        qs.push(makeQuizQuestion(p, lex));
      }
      setQuestions(qs);
    })();
  }, [lang]);

  const q = questions[index];

  async function pick(i: number) {
    if (picked !== null || !q || !pack) return;
    setPicked(i);
    const ok = i === q.answerIndex;
    if (ok) setScore((s) => s + 1);
    await db.practiceLogs.add({
      at: Date.now(),
      lang,
      lexemeId: q.lexeme.id,
      exerciseType: 'quiz_vocab',
      success: ok,
      elapsedMs: 0,
    });
  }

  if (!pack || questions.length === 0) return <p>Chargement du quiz…</p>;
  if (index >= questions.length) {
    return (
      <section className="panel">
        <h2>Quiz terminé</h2>
        <p>
          Score : {score} / {questions.length}
        </p>
        <button className="primary" onClick={onExit}>
          Retour
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <p className="progress-line">
        Question {index + 1} / {questions.length}
      </p>
      <h2 className="gloss">{q.lexeme.lemma}<span className="level-badge">Niveau {lexemeLevel(q.lexeme)}</span></h2>
      {q.lexeme.audio?.file && (
        <button
          className="audio-btn"
          onClick={() => {
            const url = audioUrl(pack, q.lexeme.audio?.file ?? null);
            if (url) new Audio(url).play().catch(() => undefined);
          }}
        >
          🔊 Écouter
        </button>
      )}
      <div className="options">
        {q.options.map((opt, i) => (
          <button
            key={opt}
            className={
              picked === null ? 'option' : i === q.answerIndex ? 'option correct' : picked === i ? 'option wrong' : 'option'
            }
            onClick={() => void pick(i)}
            disabled={picked !== null}
          >
            {opt}
          </button>
        ))}
      </div>
      {picked !== null && (
        <button className="primary" onClick={() => { setPicked(null); setIndex(index + 1); }}>
          {index + 1 >= questions.length ? 'Voir le score' : 'Suivant'}
        </button>
      )}
      <button className="link" onClick={onExit}>
        Quitter le quiz
      </button>
    </section>
  );
}
