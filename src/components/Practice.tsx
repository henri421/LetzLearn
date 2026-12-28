import { useState } from 'react';
import Quiz from './Quiz';
import Phrases from './Phrases';
import Listening from './Listening';
import ListeningPhrases from './ListeningPhrases';
import Pronunciation from './Pronunciation';
import Conjugation from './Conjugation';
import GrammarQuiz from './GrammarQuiz';
import Reading from './Reading';
import Writing from './Writing';
import { useBackHandler } from '../engine/navigation';

interface Props {
  lang: string;
  onExit: () => void;
}

type Sub = 'menu' | 'quiz' | 'phrases' | 'listening' | 'listeningPhrases' | 'pronunciation' | 'conjugation' | 'grammar' | 'reading' | 'writing';

export default function Practice({ lang, onExit }: Props) {
  const [sub, setSub] = useState<Sub>('menu');

  useBackHandler(() => {
    if (sub !== 'menu') {
      setSub('menu');
      return true;
    }
    return false;
  }, [sub]);

  if (sub === 'quiz') return <Quiz lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'phrases') return <Phrases lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'listening') return <Listening lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'listeningPhrases') return <ListeningPhrases lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'pronunciation') return <Pronunciation lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'conjugation') return <Conjugation lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'grammar') return <GrammarQuiz lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'reading') return <Reading lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'writing') return <Writing lang={lang} onExit={() => setSub('menu')} />;

  return (
    <section className="panel">
      <h2>S'entraîner</h2>
      <div className="menu">
        <button className="menu-card" onClick={() => setSub('quiz')}>
          <strong>Quiz vocabulaire</strong>
          <span>Devine le sens d'un mot (QCM)</span>
        </button>
        <button className="menu-card" onClick={() => setSub('listening')}>
          <strong>Écoute</strong>
          <span>Écoute l'audio d'un mot et devine le sens</span>
        </button>
        <button className="menu-card" onClick={() => setSub('listeningPhrases')}>
          <strong>Écoute de phrases</strong>
          <span>Écoute une phrase et choisis sa traduction</span>
        </button>
        <button className="menu-card" onClick={() => setSub('pronunciation')}>
          <strong>Prononciation</strong>
          <span>Écoute le modèle, enregistre-toi, la reconnaissance vocale évalue automatiquement</span>
        </button>
        <button className="menu-card" onClick={() => setSub('conjugation')}>
          <strong>Conjugaison</strong>
          <span>Complète les tableaux de conjugaison du parcours (A1-B2)</span>
        </button>
        <button className="menu-card" onClick={() => setSub('grammar')}>
          <strong>Quiz de grammaire</strong>
          <span>QCM tirées des unités du parcours (A1-C2)</span>
        </button>
        <button className="menu-card" onClick={() => setSub('reading')}>
          <strong>Lire</strong>
          <span>Lis un texte court (A1-C1) et réponds aux questions</span>
        </button>
        <button className="menu-card" onClick={() => setSub('writing')}>
          <strong>Écrire</strong>
          <span>Rédige des textes libres notés A1-C1 (enregistrés dans les stats)</span>
        </button>
        <button className="menu-card" onClick={() => setSub('phrases')}>
          <strong>Exercices de phrases</strong>
          <span>Phrases à trous et remise en ordre</span>
        </button>
      </div>
      <button className="link" onClick={onExit}>
        Retour
      </button>
    </section>
  );
}
