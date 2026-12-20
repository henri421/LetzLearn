const BASE = import.meta.env.BASE_URL;

import { useEffect, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import AudioButton from './AudioButton';
import { db } from '../db/database';

interface Props {
  lang: string;
  onExit: () => void;
}

interface PhraseQuestion {
  audioUrl: string;
  text: string;
  fr: string;
  options: string[];
  answerIndex: number;
}

const NB = 8;

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ListeningPhrases({ lang, onExit }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [questions, setQuestions] = useState<PhraseQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      // Audio de phrase + traduction FR si dispo, sinon glose du mot.
      const withAudio = p.lexemes.flatMap((l) =>
        l.examples.filter((e) => e.audio).map((e) => ({ lex: l, ex: e, fr: e.fr || l.senses[0].gloss_fr })),
      );
      const qs: PhraseQuestion[] = [];
      const used = new Set<string>();
      let guard = 0;
      while (qs.length < NB && guard++ < 300 && withAudio.length > 0) {
        const { ex, fr } = withAudio[Math.floor(Math.random() * withAudio.length)];
        if (used.has(ex.text)) continue;
        used.add(ex.text);
        const distractors = shuffle(
          withAudio.filter((w) => w.ex.text !== ex.text).map((w) => w.fr),
          Math.random,
        ).filter((f) => f !== fr).slice(0, 3);
        const options = shuffle([fr, ...distractors], Math.random);
        qs.push({
          audioUrl: `${BASE}packs/${p.lang}-${p.source_lang}/audio/${ex.audio}`,
          text: ex.text,
          fr,
          options,
          answerIndex: options.indexOf(fr),
        });
      }
      setQuestions(qs);
    })();
  }, [lang]);

  const q = questions[index];

  async function pick(i: number) {
    if (picked !== null || !q) return;
    setPicked(i);
    const ok = i === q.answerIndex;
    if (ok) setScore((s) => s + 1);
    await db.practiceLogs.add({
      at: Date.now(),
      lang,
      lexemeId: null,
      exerciseType: 'listening_phrase',
      success: ok,
      elapsedMs: 0,
    });
  }

  if (!pack || questions.length === 0) return <p>Chargement…</p>;
  if (index >= questions.length) {
    return (
      <section className="panel">
        <h2>Écoute de phrases terminée</h2>
        <p>Score : {score} / {questions.length}</p>
        <button className="primary" onClick={onExit}>Retour</button>
      </section>
    );
  }

  return (
    <section className="panel">
      <p className="progress-line">Phrase {index + 1} / {questions.length} — que dit-on ?</p>
      <AudioButton key={`${index}-${q.audioUrl}`} url={q.audioUrl} label="Écouter la phrase" autoPlay />
      <div className="options">
        {q.options.map((opt, i) => (
          <button
            key={opt}
            className={picked === null ? 'option' : i === q.answerIndex ? 'option correct' : picked === i ? 'option wrong' : 'option'}
            onClick={() => void pick(i)}
            disabled={picked !== null}
          >
            {opt}
          </button>
        ))}
      </div>
      {picked !== null && (
        <p className="sentence">{q.text} — {q.fr}</p>
      )}
      {picked !== null && (
        <button className="primary" onClick={() => { setPicked(null); setIndex(index + 1); }}>
          {index + 1 >= questions.length ? 'Voir le score' : 'Suivant'}
        </button>
      )}
      <button className="link" onClick={onExit}>Quitter</button>
    </section>
  );
}
