import { readdirSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AudioButton from './AudioButton';

describe('AudioButton', () => {
  it('rend un élément audio avec le bouton de lecture complet', () => {
    const html = renderToStaticMarkup(<AudioButton url="kafen1.ogg" />);
    expect(html).toContain('<audio');
    expect(html).toContain('src="kafen1.ogg"');
    expect(html).toContain('▶ Écouter');
  });

  it('rend la variante compacte avec la même source audio', () => {
    const html = renderToStaticMarkup(<AudioButton compact url="mot.wav" label="Écouter le mot" />);
    expect(html).toContain('src="mot.wav"');
    expect(html).toContain('mini-audio');
    expect(html).toContain('aria-label="Écouter le mot"');
  });
});

describe('couverture des exercices audio', () => {
  it('aucun composant ne contourne le lecteur commun', () => {
    const offenders: string[] = [];
    for (const file of readdirSync('src/components')) {
      if (!file.endsWith('.tsx') || file === 'AudioButton.tsx') continue;
      const source = readFileSync(`src/components/${file}`, 'utf8');
      if (/new Audio\(|\.play\(/.test(source)) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });

  it('tous les modes audio utilisent le lecteur commun', () => {
    const modes = [
      'Session.tsx',
      'Listening.tsx',
      'ListeningPhrases.tsx',
      'Pronunciation.tsx',
      'Quiz.tsx',
      'Themes.tsx',
      'Dictionary.tsx',
    ];
    for (const mode of modes) {
      const source = readFileSync(`src/components/${mode}`, 'utf8');
      expect(source, mode).toContain('<AudioButton');
    }
  });
});
