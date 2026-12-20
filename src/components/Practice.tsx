import { useState } from 'react';
import Quiz from './Quiz';
import Phrases from './Phrases';
import Listening from './Listening';
import ListeningPhrases from './ListeningPhrases';
import Pronunciation from './Pronunciation';
import Conjugation from './Conjugation';

interface Props {
  lang: string;
  onExit: () => void;
}

type Sub = 'menu' | 'quiz' | 'phrases' | 'listening' | 'listeningPhrases' | 'pronunciation' | 'conjugation';

export default function Practice({ lang, onExit }: Props) {
  const [sub, setSub] = useState<Sub>('menu');

  if (sub === 'quiz') return <Quiz lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'phrases') return <Phrases lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'listening') return <Listening lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'listeningPhrases') return <ListeningPhrases lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'pronunciation') return <Pronunciation lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'conjugation') return <Conjugation lang={lang} onExit={() => setSub('menu')} />;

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
