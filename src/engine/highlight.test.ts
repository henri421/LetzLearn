import { describe, expect, it } from 'vitest';
import { highlightLemma } from './highlight';

describe('highlightLemma', () => {
  it('surligne moien sans modifier la ponctuation', () => {
    const sentence = 'moien , Madamm, wat kann ech fir Iech maachen ?';
    const result = highlightLemma(sentence, 'moien');

    expect(result.find((segment) => segment.match)?.text).toBe('moien');
    expect(result.map((segment) => segment.text).join('')).toBe(sentence);
  });

  it('reconnaît une forme fléchie avec un changement de voyelle', () => {
    const result = highlightLemma("d' Toilettë fir Männer a Frae si getrennt", 'Mann');

    expect(result.find((segment) => segment.match)?.text).toBe('Männer');
  });

  it('reconnaît un pluriel formé par suffixe', () => {
    const result = highlightLemma("d' Toilettë fir Männer a Frae si getrennt", 'Fra');

    expect(result.find((segment) => segment.match)?.text).toBe('Frae');
  });

  it('surligne une correspondance exacte', () => {
    const result = highlightLemma('meng Schwëster erwaart hiert drëtt Kand', 'Kand');

    expect(result.find((segment) => segment.match)?.text).toBe('Kand');
  });

  it('préfère une correspondance exacte à un préfixe précédent', () => {
    const result = highlightLemma('Manner und Mann', 'Mann');

    expect(result.filter((segment) => segment.match).map((segment) => segment.text)).toEqual(['Mann']);
  });

  it("n'applique pas de préfixe aux lemmes de moins de trois lettres", () => {
    const result = highlightLemma('all dass', 'al');

    expect(result.every((segment) => !segment.match)).toBe(true);
  });

  it('laisse la phrase inchangée si le lemme est absent', () => {
    const sentence = 'meng Schwëster erwaart hiert drëtt Kand';

    expect(highlightLemma(sentence, 'absent')).toEqual([{ text: sentence, match: false }]);
  });

  it('laisse la phrase inchangée si le lemme est vide', () => {
    const sentence = 'Moien Madamm';

    expect(highlightLemma(sentence, '   ')).toEqual([{ text: sentence, match: false }]);
  });
});
