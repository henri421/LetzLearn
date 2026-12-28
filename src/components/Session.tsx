import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Pack } from '../schema/pack';
import { audioUrl, loadPack } from '../engine/packLoader';
import AudioButton from './AudioButton';
import { buildSession, cardId, type SessionItem } from '../engine/session';
import { loadSettings, type SessionSettings } from '../engine/settings';
import { answersMatchAny, isDiacriticFreeMatch } from '../engine/normalize';
import { newCard, schedule, type Card, type Grade } from '../engine/fsrs';
import { db } from '../db/database';
import { highlightLemma } from '../engine/highlight';

interface Props {
  lang: string;
  onExit: () => void;
}

type Phase = 'answer' | 'feedback' | 'done';

export default function Session({ lang, onExit }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [items, setItems] = useState<SessionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('answer');
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [diacriticFree, setDiacriticFree] = useState(false);
  const [results, setResults] = useState<{ good: number; again: number }>({ good: 0, again: 0 });
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SessionSettings | null>(null);
  const [rated, setRated] = useState(false);
  const itemStartRef = useRef<number>(Date.now());

  useEffect(() => {
    itemStartRef.current = Date.now();
  }, [index]);

  // Plafond de durée de session (plan v2 : 10 min par défaut).
  useEffect(() => {
    if (!settings || phase === 'done') return;
    const t = setInterval(() => {
      if (Date.now() - sessionStartRef.current > settings.maxMinutes * 60_000) setPhase('done');
    }, 15_000);
    return () => clearInterval(t);
  }, [settings, phase]);
  const sessionStartRef = useRef(Date.now());

  useEffect(() => {
    void (async () => {
      try {
        const p = await loadPack(lang);
        setPack(p);
        const st = await loadSettings(lang);
        setSettings(st);
        setItems(await buildSession(p, lang, { newPerDay: st.newPerDay }));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [lang]);

  const item = items[index];

  const submit = useCallback(() => {
    if (!pack || !item) return;
    const expected = item.kind === 'sentence' && item.example ? item.example.text : item.lexeme.lemma;
    const ok = answersMatchAny(input, [expected, ...(item.lexeme.accepted_answers ?? [])], pack.normalization);
    const df = isDiacriticFreeMatch(input, expected, pack.normalization);
    setCorrect(ok);
    setDiacriticFree(df);
    setPhase('feedback');
  }, [pack, item, input]);

  const rate = useCallback(
    async (grade: Grade) => {
      if (!pack || !item || rated) return;
      setRated(true);
      const started = Date.now();
      const elapsedMs = started - itemStartRef.current;
      const id = cardId(item.lexeme.id, item.skill);
      const existing = await db.cards.get(id);
      const prev = (existing?.fsrs as Card | undefined) ?? newCard();
      const { card, log } = schedule(prev, grade);
      const state = {
        cardId: id,
        lexemeId: item.lexeme.id,
        skill: item.skill,
        lang,
        fsrs: card,
        due: card.due.getTime(),
        lastRating: grade,
        updatedAt: started,
      };
      await db.cards.put(state);
      await db.reviewLogs.add({
        cardId: id,
        reviewedAt: started,
        rating: grade,
        stateBefore: String(log.state),
        stateAfter: String(card.state),
        scheduledDays: log.scheduled_days ?? 0,
        elapsedMs,
      });
      setResults((r) => ({ good: r.good + (grade >= 3 ? 1 : 0), again: r.again + (grade === 1 ? 1 : 0) }));
      setInput('');
      setRated(false);
      setPhase('answer');
      setCorrect(null);
      // M3 : une carte notée Again revient dans la session, après ~againDelayMin positions.
      const willRepeat = grade === 1 && settings !== null;
      if (willRepeat) {
        const back = Math.max(1, Math.round(settings.againDelayMin / 2));
        setItems((prev) => {
          const next = [...prev];
          next.splice(Math.min(index + 1 + back, next.length), 0, item);
          return next;
        });
      }
      setIndex((i) => i + 1);
      if (index + 1 >= items.length + (willRepeat ? 1 : 0)) setPhase('done');
    },
    [pack, item, items.length, index, lang, rated, settings],
  );

  const done = useMemo(() => phase === 'done', [phase]);

  if (error) return <p className="error">{error}</p>;
  if (!pack || items.length === 0 && !done) return <p>Chargement de la session…</p>;
  if (done || !item) {
    return (
      <section className="panel">
        <h2>Session terminée</h2>
        <p>
          {results.good} réussite{results.good > 1 ? 's' : ''}, {results.again} à revoir.
        </p>
        <button className="primary" onClick={onExit}>
          Retour
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="segments-row">
        {items.length <= 40 ? (
          <div
            className="segments"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={items.length}
            aria-valuenow={index}
            aria-valuetext={`Carte ${index + 1} sur ${items.length}`}
            aria-label="Progression de la session"
          >
            {items.map((_, i) => (
              <span key={i} className={i < index ? 'segment done' : i === index ? 'segment current' : 'segment'} />
            ))}
          </div>
        ) : (
          <div
            className="bar segments-continuous"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={items.length}
            aria-valuenow={index}
            aria-valuetext={`Carte ${index + 1} sur ${items.length}`}
            aria-label="Progression de la session"
          >
            <div className="bar-fill" style={{ width: `${(index / items.length) * 100}%` }} />
          </div>
        )}
        <span className="segments-count">{index + 1} / {items.length}</span>
      </div>
      <p className="progress-line">
        {item.kind === 'sentence'
          ? 'Production — traduis la phrase'
          : item.skill === 'listening'
            ? item.kind === 'new' ? 'Nouveau mot — écoute' : 'Écoute — à revoir'
            : item.kind === 'new' ? 'Nouveau mot' : 'À revoir'}
      </p>
      <h2 className="gloss">
        {item.kind === 'sentence'
          ? item.example?.fr ?? item.lexeme.senses[0].gloss_fr
          : item.skill === 'listening'
            ? '🎧 Écoute et écris ce que tu entends'
            : item.lexeme.senses[0].gloss_fr}
      </h2>
      {phase === 'feedback' && (
        <>
          {item.lexeme.ipa && <p className="ipa">[{item.lexeme.ipa}]</p>}
          {(() => {
            const ex = item.lexeme.examples.find((e) => e.fr) ?? item.lexeme.examples[0];
            return ex ? (
              <>
                <p className="example-line">
                  {highlightLemma(ex.text, item.lexeme.lemma).map((segment, i) =>
                    segment.match ? (
                      <strong key={i} className="example-hit">{segment.text}</strong>
                    ) : (
                      <span key={i}>{segment.text}</span>
                    ),
                  )}
                  {ex.fr && <span className="example-fr"> — {ex.fr}</span>}
                </p>
                {ex.note && (
                  <div className="sentence-note">
                    {ex.note.split('\n').map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                )}
              </>
            ) : null;
          })()}
          {item.lexeme.audio?.file && pack && (
            <AudioButton url={audioUrl(pack, item.lexeme.audio.file) ?? ''} label={`Écouter ${item.lexeme.lemma}`} autoPlay />
          )}
        </>
      )}

      {phase === 'answer' && item.skill === 'listening' && item.lexeme.audio?.file && pack && (
        <AudioButton url={audioUrl(pack, item.lexeme.audio.file) ?? ''} label={`Écouter ${item.lexeme.lemma}`} autoPlay />
      )}

      {phase === 'answer' && (
        <>
          <input
            className="answer-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && input.trim() && submit()}
            placeholder="Ta réponse en luxembourgeois"
          />
          <button className="primary" onClick={submit} disabled={!input.trim()}>
            Vérifier
          </button>
        </>
      )}

      {phase === 'feedback' && (
        <div className={correct ? 'feedback ok' : 'feedback ko'}>
          <p>
            {correct
              ? diacriticFree
                ? 'Correct sans les diacritiques — note Hard.'
                : 'Correct !'
              : `La bonne réponse : ${item.kind === 'sentence' && item.example ? item.example.text : item.lexeme.lemma}`}
          </p>
          {correct ? (
            <div className="rating-row">
              <button onClick={() => void rate(diacriticFree ? 2 : 3)}>{diacriticFree ? 'Hard' : 'Good'}</button>
              <button onClick={() => void rate(4)}>Easy</button>
            </div>
          ) : (
            <div className="rating-row">
              <button onClick={() => void rate(1)}>Encore (Again)</button>
            </div>
          )}
        </div>
      )}
      <button className="link" onClick={onExit}>
        Quitter la session
      </button>
    </section>
  );
}
