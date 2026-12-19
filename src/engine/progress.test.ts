import { describe, expect, it } from 'vitest';
import { currentStreak, levelRank, subLevel } from './progress';
import { cardId } from './session';

describe('subLevel', () => {
  it('découpe un niveau macro en .1/.2', () => {
    expect(subLevel('A1', 1, 10)).toBe('A1.1');
    expect(subLevel('A1', 5, 10)).toBe('A1.1');
    expect(subLevel('A1', 6, 10)).toBe('A1.2');
    expect(subLevel('A1', 10, 10)).toBe('A1.2');
    expect(subLevel('C2', 1, 3)).toBe('C2');
    expect(subLevel(null, 1, 3)).toBe('—');
  });
});

describe('levelRank', () => {
  it('ordonne A1.1 < A1.2 < ... < C2', () => {
    expect(levelRank('A1.1')).toBeLessThan(levelRank('A1.2'));
    expect(levelRank('A2.2')).toBeLessThan(levelRank('B1.1'));
    expect(levelRank('C2')).toBeGreaterThan(levelRank('C1.2'));
  });
});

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
