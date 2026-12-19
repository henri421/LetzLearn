import { describe, expect, it } from 'vitest';
import type { Normalization } from '../schema/types';
import { scorePronunciation } from './pronunciationScore';

const lb: Normalization = {
  lowercase: true,
  fold_diacritics: { ë: 'e', é: 'e', ä: 'a' },
  punctuation: ' .,;:!?',
  accepted_without_diacritics: true,
};

describe('scorePronunciation', () => {
  it('exact quand la transcription correspond', () => {
    expect(scorePronunciation('Moien', 'Moien', lb)).toBe('exact');
    expect(scorePronunciation('moien !', 'Moien', lb)).toBe('exact');
  });

  it('close quand il y a une petite faute', () => {
    expect(scorePronunciation('moin', 'Moien', lb)).toBe('close');
  });

  it('miss quand c\'est trop éloigné', () => {
    expect(scorePronunciation('gudden Owend', 'Moien', lb)).toBe('miss');
    expect(scorePronunciation('', 'Moien', lb)).toBe('miss');
  });
});
