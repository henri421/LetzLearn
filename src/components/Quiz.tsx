const BASE = import.meta.env.BASE_URL;

import { useEffect, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { makeQuizQuestion, type QuizQuestion } from '../engine/exercises';
import AudioButton from './AudioButton';
import { db } from '../db/database';
import { loadSettings, type SessionSettings } from '../engine/settings';
import { highlightLemma } from '../engine/highlight';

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
  const [rated, setRated] = useState(false);
  const [score, setScore] = useState(0);
  const [settings, setSettings] = useState<SessionSettings | null>(null);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      setSettings(await loadSettings(lang));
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

  function advance() {
    setPicked(null);
    setRated(false);
    setIndex((i) => i + 1);
  }

  // Passage automatique à la question suivante après le délai réglé dans les options.
  useEffect(() => {
    if (!rated || !settings || settings.quizNextDelaySec <= 0) return;
    const t = setTimeout(advance, settings.quizNextDelaySec * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rated, index, settings]);

  const pluralForm =
    q?.lexeme.pos === 'SUBST'
      ? q.lexeme.forms.find((f) => f.features && f.features.kind === 'plural')?.form
      : undefined;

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

  // Volet de notation façon Anki (auto-évaluation, journal de pratique uniquement).
  async function rate(label: string) {
    if (rated || !q) return;
    setRated(true);
    await db.practiceLogs.add({
      at: Date.now(),
      lang,
      lexemeId: q.lexeme.id,
      exerciseType: `quiz_vocab_rated:${label}`,
      success: label !== 'Encore',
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
      <h2 className="gloss">{q.lexeme.lemma}</h2>
      {q.lexeme.audio?.file && (
        <AudioButton
          url={`${BASE}packs/${pack.lang}-${pack.source_lang}/audio/${q.lexeme.audio.file}`}
          label={`Écouter ${q.lexeme.lemma}`}
          autoPlay={picked !== null}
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
        <div className={picked === q.answerIndex ? 'feedback ok' : 'feedback ko'}>
          <p>
            <strong>{q.lexeme.lemma}</strong>
            {' — '}
            {q.lexeme.senses[0].gloss_fr}
            {pluralForm && (
              <>
                {' ; '}
                <strong>{pluralForm}</strong>
                {' — '}
                {q.lexeme.senses[0].gloss_fr} (pl.)
              </>
            )}
          </p>
          {q.lexeme.examples[0] && (
            <p className="example-line">
              {highlightLemma(q.lexeme.examples[0].text, q.lexeme.lemma).map((segment, i) =>
                segment.match ? (
                  <strong key={i} className="example-hit">{segment.text}</strong>
                ) : (
                  <span key={i}>{segment.text}</span>
                ),
              )}
            </p>
          )}
          {!rated && (
            <div className="rating-row">
              {['Encore', 'Difficile', 'Bien', 'Facile'].map((label) => (
                <button key={label} onClick={() => void rate(label)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {picked !== null && rated && settings && settings.quizNextDelaySec > 0 && (
        <p className="info">Question suivante dans {settings.quizNextDelaySec} s…</p>
      )}
      {picked !== null && (
        <button className="primary" onClick={advance}>
          {index + 1 >= questions.length ? 'Voir le score' : 'Suivant'}
        </button>
      )}
      <button className="link" onClick={onExit}>
        Quitter le quiz
      </button>
    </section>
  );
}
