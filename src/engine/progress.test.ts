import { describe, expect, it } from 'vitest';
import { currentStreak } from './progress';
import { cardId } from './session';

describe('currentStreak', () => {
  it('compte les jours consécutifs de révision', () => {
    const day = 86_400_000;
    const now = Date.now();
    const ts = [now, now - day, now - 2 * day];
    expect(currentStreak(ts)).toBe(3);
  });

  it('tolère l\'absence d\'aujourd\'hui (série en cours)', () => {
    const day = 86_400_000;
    const now = Date.now();
    expect(currentStreak([now - day, now - 2 * day])).toBe(2);
  });

  it('retombe à 0 après un trou', () => {
    const day = 86_400_000;
    const now = Date.now();
    expect(currentStreak([now - 5 * day])).toBe(0);
    expect(currentStreak([])).toBe(0);
  });
});

describe('cardId', () => {
  it('combine lexeme et compétence', () => {
    expect(cardId('lb:lod:hunn1', 'production')).toBe('lb:lod:hunn1#production');
  });
});
