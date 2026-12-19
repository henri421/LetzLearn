import { describe, expect, it } from 'vitest';
import type { Normalization } from '../schema/types';
import { answersMatch, isDiacriticFreeMatch, normalizeInput } from './normalize';

const lb: Normalization = {
  lowercase: true,
  fold_diacritics: { ë: 'e', é: 'e', ä: 'a', ô: 'o', û: 'u' },
  punctuation: ' .,;:!?',
  accepted_without_diacritics: true,
};

describe('normalizeInput', () => {
  it('replie casse, diacritiques et ponctuation', () => {
    expect(normalizeInput('  Wéi   geet et? ', lb)).toBe('wei geet et');
  });
});

describe('answersMatch', () => {
  it('accepte une saisie équivalente après normalisation', () => {
    expect(answersMatch('moien!', 'Moien', lb)).toBe(true);
    expect(answersMatch('fënnef', 'fënnef', lb)).toBe(true);
    expect(answersMatch('fenn ef', 'fënnef', lb)).toBe(false);
  });
});

describe('isDiacriticFreeMatch', () => {
  it('détecte une réponse correcte sans diacritiques', () => {
    expect(isDiacriticFreeMatch('fennef', 'fënnef', lb)).toBe(true);
    expect(isDiacriticFreeMatch('fënnef', 'fënnef', lb)).toBe(false);
    expect(isDiacriticFreeMatch('moien', 'Moien', lb)).toBe(false);
  });
});

describe('casse (majuscules)', () => {
  it('accepte une réponse sans majuscule (nom luxembourgeois)', () => {
    expect(answersMatch('hunn', 'Hunn', lb)).toBe(true);
    expect(answersMatch('moien', 'Moien', lb)).toBe(true);
    expect(answersMatch('kaffi', 'Kaffi', lb)).toBe(true);
  });
});

describe('answersMatchAny', () => {
  it('accepte les réponses alternatives (synonymes)', async () => {
    const { answersMatchAny } = await import('./normalize');
    expect(answersMatchAny('hunn', ['hunn', 'hunn'], lb)).toBe(true);
    expect(answersMatchAny('besoin', ['hunn'], lb)).toBe(false);
    expect(answersMatchAny('hunn', ['sinn', 'hunn'], lb)).toBe(true);
  });
});
