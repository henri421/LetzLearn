import { describe, expect, it } from 'vitest';
import type { Normalization } from '../schema/types';
import { answersMatch, isDiacriticFreeMatch, normalizeInput } from './normalize';

const lb: Normalization = {
  lowercase: true,
  fold_diacritics: { ë: 'e', é: 'e', ä: 'a', ô: 'o', û: 'u' },
  punctuation: ' .,;:!?',
  accepted_without_diacritics: true,
};

const en: Normalization = {
  lowercase: true,
  fold_diacritics: {},
  punctuation: " .,;:!?«»\"'()-",
  accepted_without_diacritics: false,
};

const de: Normalization = {
  lowercase: true,
  fold_diacritics: { ä: 'a', ö: 'o', ü: 'u', ß: 'ss' },
  punctuation: " .,;:!?«»\"'()-",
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
  it('accepte une réponse sans majuscule', () => {
    expect(answersMatch('hunn', 'Hunn', lb)).toBe(true);
    expect(answersMatch('moien', 'Moien', lb)).toBe(true);
  });
});

describe('answersMatchAny', () => {
  it('accepte les réponses alternatives (synonymes)', async () => {
    const { answersMatchAny } = await import('./normalize');
    expect(answersMatchAny('villmools', ['Merci', 'Villmools'], lb)).toBe(true);
    expect(answersMatchAny('besoin', ['hunn'], lb)).toBe(false);
  });
});

describe('normalisation anglais', () => {
  it('replie la casse et ignore la ponctuation, sans toucher aux diacritiques', () => {
    expect(normalizeInput('  Hello,   World! ', en)).toBe('hello world');
    expect(normalizeInput("What's up?", en)).toBe('whats up');
  });

  it('accepte une saisie équivalente après normalisation', () => {
    expect(answersMatch('Thank you!', 'thank you', en)).toBe(true);
    expect(answersMatch('goodbye', 'hello', en)).toBe(false);
  });

  it("n'accepte pas de variante sans diacritiques (l'anglais n'en a pas)", () => {
    expect(isDiacriticFreeMatch('cafe', 'café', en)).toBe(false);
  });
});

describe('normalisation allemand', () => {
  it('replie ä/ö/ü et ß, ignore la ponctuation', () => {
    expect(normalizeInput('  Grüße! ', de)).toBe('grusse');
    expect(normalizeInput('schön', de)).toBe('schon');
  });

  it('accepte une saisie équivalente après normalisation', () => {
    expect(answersMatch('Danke!', 'danke', de)).toBe(true);
    expect(answersMatch('strasse', 'Straße', de)).toBe(true);
  });

  it('détecte une réponse correcte sans diacritiques (notée Hard)', () => {
    expect(isDiacriticFreeMatch('schon', 'schön', de)).toBe(true);
    expect(isDiacriticFreeMatch('danke', 'Danke', de)).toBe(false);
  });
});
