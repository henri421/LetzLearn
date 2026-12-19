import { useState } from 'react';
import Quiz from './Quiz';
import Phrases from './Phrases';

interface Props {
  lang: string;
  onExit: () => void;
}

type Sub = 'menu' | 'quiz' | 'phrases';

export default function Practice({ lang, onExit }: Props) {
  const [sub, setSub] = useState<Sub>('menu');

  if (sub === 'quiz') return <Quiz lang={lang} onExit={() => setSub('menu')} />;
  if (sub === 'phrases') return <Phrases lang={lang} onExit={() => setSub('menu')} />;

  return (
    <section className="panel">
      <h2>S'entraîner</h2>
      <div className="menu">
        <button className="menu-card" onClick={() => setSub('quiz')}>
          <strong>Quiz vocabulaire</strong>
          <span>Devine le sens d'un mot (QCM)</span>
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
