import { useEffect, useMemo, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { makeCloze, makeWordOrder, type ClozeExercise, type WordOrderExercise } from '../engine/exercises';
import { answersMatchAny } from '../engine/normalize';
import { db } from '../db/database';

interface Props {
  lang: string;
  onExit: () => void;
}

type Mode = 'cloze' | 'order';

export default function Phrases({ lang, onExit }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [mode, setMode] = useState<Mode>('cloze');
  const [cloze, setCloze] = useState<ClozeExercise | null>(null);
  const [order, setOrder] = useState<WordOrderExercise | null>(null);
  const [input, setInput] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [done, setDone] = useState(0);

  const lexemesWithExamples = useMemo(
    () => (pack ? pack.lexemes.filter((l) => l.examples.length > 0) : []),
    [pack],
  );

  useEffect(() => {
    void loadPack(lang).then(setPack);
  }, [lang]);

  function nextCloze() {
    if (lexemesWithExamples.length === 0) return;
    const lex = lexemesWithExamples[Math.floor(Math.random() * lexemesWithExamples.length)];
    setCloze(makeCloze(lex));
    setInput('');
    setChecked(null);
  }

  function nextOrder() {
    if (lexemesWithExamples.length === 0) return;
    const lex = lexemesWithExamples[Math.floor(Math.random() * lexemesWithExamples.length)];
    setOrder(makeWordOrder(lex));
    setPicked([]);
    setChecked(null);
  }

  useEffect(() => {
    if (pack) {
      if (mode === 'cloze') nextCloze();
      else nextOrder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack, mode]);

  async function log(exerciseType: string, success: boolean, lexemeId: string | null) {
    await db.practiceLogs.add({ at: Date.now(), lang, lexemeId, exerciseType, success, elapsedMs: 0 });
  }

  function checkCloze() {
    if (!pack || !cloze) return;
    const ok = answersMatchAny(input, [cloze.answer, ...(cloze.lexeme?.accepted_answers ?? [])], pack.normalization);
    setChecked(ok);
    void log('cloze', ok, cloze.lexeme.id);
    if (ok) setDone((d) => d + 1);
  }

  function checkOrder() {
    if (!order) return;
    const ok = picked.join(' ') === order.solution.join(' ');
    setChecked(ok);
    void log('word_order', ok, order.lexeme.id);
    if (ok) setDone((d) => d + 1);
  }

  if (!pack) return <p>Chargement…</p>;
  if (lexemesWithExamples.length === 0) {
    return (
      <section className="panel">
        <p>Aucune phrase d'exemple disponible pour le moment.</p>
        <button className="primary" onClick={onExit}>
          Retour
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="mode-switch">
        <button className={mode === 'cloze' ? 'active' : ''} onClick={() => setMode('cloze')}>
          Phrase à trous
        </button>
        <button className={mode === 'order' ? 'active' : ''} onClick={() => setMode('order')}>
          Remettre dans l'ordre
        </button>
      </div>
      <p className="progress-line">{done} exercice{done > 1 ? 's' : ''} réussi{done > 1 ? 's' : ''}</p>

      {mode === 'cloze' && cloze && (
        <>
          <p className="sentence">{cloze.prompt}</p>
          {checked === null ? (
            <>
              <input
                className="answer-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && checkCloze()}
                placeholder="Le mot manquant…"
                autoFocus
              />
              <button className="primary" onClick={checkCloze}>
                Vérifier
              </button>
            </>
          ) : (
            <div className={checked ? 'feedback ok' : 'feedback ko'}>
              <p>{checked ? 'Correct !' : `Réponse : ${cloze.answer}`}</p>
              <p className="sentence-full">{cloze.fullSentence}</p>
              {cloze.translation && (
                <p className="sentence-translation">{cloze.translation}</p>
              )}
              {cloze.note && (
                <div className="sentence-note">
                  {cloze.note.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}
              <button className="primary" onClick={nextCloze}>
                Phrase suivante
              </button>
            </div>
          )}
        </>
      )}

      {mode === 'order' && order && (
        <>
          <div className="tokens">
            {order.tokens.map((t, i) => (
              <button
                key={`${t}-${i}`}
                className="token"
                disabled={picked.includes(`${t}-${i}`)}
                onClick={() => setPicked([...picked, `${t}-${i}`])}
              >
                {t}
              </button>
            ))}
          </div>
          <p className="sentence">
            {picked.map((p) => order.tokens[Number(p.split('-').pop())]).join(' ') || '…'}
          </p>
          {checked === null ? (
            <>
              <button className="link" onClick={() => setPicked([])}>
                Réinitialiser
              </button>
              <button className="primary" onClick={checkOrder} disabled={picked.length !== order.tokens.length}>
                Vérifier
              </button>
            </>
          ) : (
            <div className={checked ? 'feedback ok' : 'feedback ko'}>
              <p>{checked ? 'Correct !' : `Réponse : ${order.solution.join(' ')}`}</p>
              <p className="sentence-full">{order.fullSentence}</p>
              {order.translation && (
                <p className="sentence-translation">{order.translation}</p>
              )}
              {order.note && (
                <div className="sentence-note">
                  {order.note.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}
              <button className="primary" onClick={nextOrder}>
                Phrase suivante
              </button>
            </div>
          )}
        </>
      )}

      <button className="link" onClick={onExit}>
        Quitter
      </button>
    </section>
  );
}
