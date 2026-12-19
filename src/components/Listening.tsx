import { useEffect, useState } from 'react';
import type { Pack, Lexeme } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import AudioButton from './AudioButton';
import { makeQuizQuestion, type QuizQuestion } from '../engine/exercises';
import { db } from '../db/database';
import { lexemeLevel } from '../engine/levels';

interface Props {
  lang: string;
  onExit: () => void;
}

const NB_QUESTIONS = 8;

export default function Listening({ lang, onExit }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      const withAudio = p.lexemes.filter((l) => l.audio?.file && l.audio.kind === 'native');
      const qs: QuizQuestion[] = [];
      const used = new Set<string>();
      let guard = 0;
      while (qs.length < NB_QUESTIONS && guard++ < 300 && withAudio.length > 0) {
        const lex: Lexeme = withAudio[Math.floor(Math.random() * withAudio.length)];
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
    const url = `/packs/${pack.lang}-${pack.source_lang}/audio/${q.lexeme.audio?.file}`;
    await db.practiceLogs.add({
      at: Date.now(),
      lang,
      lexemeId: q.lexeme.id,
      exerciseType: 'listening',
      success: ok,
      elapsedMs: 0,
    });
    void url;
  }

  if (!pack || questions.length === 0) return <p>Chargement de l'écoute…</p>;
  if (index >= questions.length) {
    return (
      <section className="panel">
        <h2>Écoute terminée</h2>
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
        Question {index + 1} / {questions.length} — que signifie cet audio ?
      </p>
      {q.lexeme.audio?.file && (
        <AudioButton
          key={q.lexeme.id}
          url={`/packs/${pack.lang}-${pack.source_lang}/audio/${q.lexeme.audio.file}`}
          label="Écouter le mot"
          autoPlay
        />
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
        <p className="sentence">
          {q.lexeme.lemma}<span className="level-badge">Niveau {lexemeLevel(q.lexeme)}</span> — {q.lexeme.senses[0].gloss_fr}
        </p>
      )}
      {picked !== null && (
        <button className="primary" onClick={() => { setPicked(null); setIndex(index + 1); }}>
          {index + 1 >= questions.length ? 'Voir le score' : 'Suivant'}
        </button>
      )}
      <button className="link" onClick={onExit}>
        Quitter
      </button>
    </section>
  );
}
