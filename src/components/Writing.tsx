import { useState } from 'react';
import { db } from '../db/database';

interface Props {
  lang: string;
  onExit: () => void;
}

const PROMPTS: { cefr: string; prompt: string; minWords: number; keyword: string }[] = [
  { cefr: 'A1', prompt: "Écris 3 phrases pour te présenter (nom, origine, un hobby).", minWords: 10, keyword: 'ech' },
  { cefr: 'A2', prompt: "Écris un court message (5 phrases) pour inviter un ami au cinéma.", minWords: 15, keyword: ' Kino' },
  { cefr: 'B1', prompt: "Raconte tes dernières vacances en 8-10 phrases (où, météo, ce que tu as fait).", minWords: 30, keyword: ' ' },
  { cefr: 'B2', prompt: "Donne ton opinion sur le télétravail (10-12 phrases, arguments pour et contre).", minWords: 40, keyword: ' ' },
  { cefr: 'C1', prompt: "Rédige une lettre formelle de réclamation (15 phrases, formules de politesse).", minWords: 50, keyword: ' ' },
];

export default function Writing({ lang, onExit }: Props) {
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);

  const p = PROMPTS[idx];
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const ok = words >= p.minWords && text.toLowerCase().includes(p.keyword);

  async function submit() {
    if (!ok) return;
    setSubmitted(true);
    await db.practiceLogs.add({
      at: Date.now(),
      lang,
      lexemeId: null,
      exerciseType: `writing:${p.cefr}`,
      success: true,
      elapsedMs: 0,
    });
  }

  function next() {
    setText('');
    setSubmitted(false);
    if (idx + 1 >= PROMPTS.length) setDone(true);
    else setIdx(idx + 1);
  }

  if (done) {
    return (
      <section className="panel">
        <h2>Écriture terminée</h2>
        <p>Tes textes sont enregistrés dans tes statistiques.</p>
        <button className="primary" onClick={onExit}>Retour</button>
      </section>
    );
  }

  return (
    <section className="panel">
      <p className="progress-line">
        Exercice {idx + 1} / {PROMPTS.length} · <span className="level-badge">{p.cefr}</span>
      </p>
      <h2 className="gloss">{p.prompt}</h2>
      <p className="info">En luxembourgeois. Minimum {p.minWords} mots.</p>
      <textarea
        className="answer-input"
        style={{ minHeight: '8rem', width: '100%' }}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Schreift hei…"
        disabled={submitted}
      />
      <p className="info">{words} mots</p>
      {!submitted ? (
        <button className="primary" onClick={() => void submit()} disabled={!ok}>
          Valider
        </button>
      ) : (
        <>
          <div className="feedback ok"><p>Texte enregistré ✓ ({words} mots)</p></div>
          <button className="primary" onClick={next}>
            {idx + 1 >= PROMPTS.length ? 'Terminer' : 'Suivant'}
          </button>
        </>
      )}
      <button className="link" onClick={onExit}>Quitter</button>
    </section>
  );
}
