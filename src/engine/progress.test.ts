import { describe, expect, it } from 'vitest';
import { currentStreak, minutesByWeekday } from './progress';
import { cardId } from './session';

describe('currentStreak', () => {
  it('compte les jours consécutifs de révision', () => {
    const day = 86_400_000;
    const now = Date.now();
    const ts = [now, now - day, now - 2 * day];
    expect(currentStreak(ts)).toBe(3);
  });

  it("tolère l'absence d'aujourd'hui (série en cours)", () => {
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

describe('minutesByWeekday', () => {
  it('retourne une semaine vide du lundi au dimanche', () => {
    const result = minutesByWeekday([], new Date(2024, 0, 3, 12));

    expect(result.map((day) => day.label)).toEqual(['L', 'M', 'M', 'J', 'V', 'S', 'D']);
    expect(result.every((day) => day.minutes === 0)).toBe(true);
    expect(result.map((day) => day.isToday)).toEqual([false, false, true, false, false, false, false]);
  });

  it('additionne les activités du jour et ignore les entrées hors semaine', () => {
    const result = minutesByWeekday(
      [
        { at: new Date(2024, 0, 8, 9).getTime(), elapsedMs: 60_000 },
        { at: new Date(2024, 0, 10, 9).getTime(), elapsedMs: 30_000 },
        { at: new Date(2024, 0, 10, 10).getTime(), elapsedMs: 30_000 },
        { at: new Date(2024, 0, 7, 12).getTime(), elapsedMs: 60_000 },
        { at: new Date(2024, 0, 15, 12).getTime(), elapsedMs: 60_000 },
      ],
      new Date(2024, 0, 10, 12),
    );

    expect(result.map((day) => day.minutes)).toEqual([1, 0, 1, 0, 0, 0, 0]);
  });

  it('identifie le dimanche comme jour courant', () => {
    const result = minutesByWeekday(
      [{ at: new Date(2024, 0, 7, 9).getTime(), elapsedMs: 120_000 }],
      new Date(2024, 0, 7, 12),
    );

    expect(result[6]).toEqual({ label: 'D', minutes: 2, isToday: true });
    expect(result.slice(0, 6).every((day) => !day.isToday)).toBe(true);
  });

  it("utilise les dates locales lors du changement d'heure", () => {
    const result = minutesByWeekday(
      [{ at: new Date(2024, 2, 31, 0, 30).getTime(), elapsedMs: 60_000 }],
      new Date(2024, 2, 31, 12),
    );

    expect(result[5].minutes).toBe(0);
    expect(result[6].minutes).toBe(1);
  });
});

describe('cardId', () => {
  it('combine lexeme et compétence', () => {
    expect(cardId('lb:lod:hunn1', 'production')).toBe('lb:lod:hunn1#production');
  });
});
