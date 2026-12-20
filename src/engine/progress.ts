import type { Pack } from '../schema/pack';
import { db } from '../db/database';
import { isKnown, isMastered, type Card } from './fsrs';

export interface WeekDayStats {
  label: string;
  minutes: number;
  isToday: boolean;
}

export interface ForecastDay {
  label: string;
  count: number;
  isToday: boolean;
}

export interface WorstWord {
  lemma: string;
  fails: number;
}

export interface LangStats {
  due: number;
  objectiveMinutes: number;
  coverageTier1: number | null;
  forecast7: ForecastDay[];
  worst: WorstWord[];
  wordOfTheDay: string | null;
  total: number;
  known: number;
  mastered: number;
  streakDays: number;
  weekMinutes: number;
  weekByDay: WeekDayStats[];
  totalReviews: number;
  successRate: number | null;
  byTier: Record<number, { total: number; known: number; mastered: number }>;
}

const DAY_LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DAY_MS = 86_400_000;

function calendarDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function minutesByWeekday(
  timestamps: { at: number; elapsedMs: number }[],
  now: Date = new Date(),
): WeekDayStats[] {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  const offset = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - offset);
  const mondayDay = calendarDay(monday);
  const ms = new Array<number>(7).fill(0);

  for (const t of timestamps) {
    const idx = (calendarDay(new Date(t.at)) - mondayDay) / DAY_MS;
    if (idx >= 0 && idx < 7) ms[idx] += t.elapsedMs;
  }

  return ms.map((value, i) => ({
    label: DAY_LABELS[i],
    minutes: Math.round(value / 60_000),
    isToday: i === offset,
  }));
}

export function currentStreak(timestamps: number[]): number {
  const daySet = new Set(timestamps.map((t) => new Date(t).toDateString()));
  if (daySet.size === 0) return 0;
  const dayMs = 86_400_000;
  let cursor = Date.now();
  if (!daySet.has(new Date(cursor).toDateString())) {
    cursor -= dayMs; // un jour sans révision ne casse pas la série en cours
    if (!daySet.has(new Date(cursor).toDateString())) return 0;
  }
  let streak = 0;
  while (daySet.has(new Date(cursor).toDateString())) {
    streak += 1;
    cursor -= dayMs;
  }
  return streak;
}

export async function computeStats(pack: Pack, lang: string): Promise<LangStats> {
  const now = Date.now();
  const cards = await db.cards.where('lang').equals(lang).toArray();
  const reviewLogs = (await db.reviewLogs.toArray()).filter((r) => r.cardId.startsWith(`${lang}:`));
  const practiceLogs = await db.practiceLogs.where('lang').equals(lang).toArray();

  const byTier: Record<number, { total: number; known: number; mastered: number }> = {};
  for (const l of pack.lexemes) {
    if (!byTier[l.tier]) byTier[l.tier] = { total: 0, known: 0, mastered: 0 };
    byTier[l.tier].total += 1;
  }

  let due = 0;
  let known = 0;
  let mastered = 0;
  const lexById = new Map(pack.lexemes.map((l) => [l.id, l]));
  for (const c of cards) {
    if (c.due <= now) due += 1;
    const card = c.fsrs as Card;
    const lex = lexById.get(c.lexemeId);
    if (isKnown(card, new Date(now))) {
      known += 1;
      const t = lex?.tier;
      if (t && byTier[t]) byTier[t].known += 1;
    }
    if (isMastered(card)) {
      mastered += 1;
      const t = lex?.tier;
      if (t && byTier[t]) byTier[t].mastered += 1;
    }
  }

  const langReviews = reviewLogs;
  const weekByDay = minutesByWeekday(
    [
      ...reviewLogs.map((r) => ({ at: r.reviewedAt, elapsedMs: r.elapsedMs })),
      ...practiceLogs.map((p) => ({ at: p.at, elapsedMs: p.elapsedMs })),
    ],
    new Date(now),
  );
  const totalPractice = practiceLogs.length;
  const successCount = practiceLogs.filter((p) => p.success).length;

  // Prévision : cartes dues par jour sur les 7 prochains jours.
  const forecast7: ForecastDay[] = [];
  const todayDay = calendarDay(new Date(now));
  for (let i = 0; i < 7; i++) {
    const dayStart = todayDay + i * DAY_MS;
    const dayEnd = dayStart + DAY_MS;
    forecast7.push({
      label: DAY_LABELS[(new Date(dayStart).getUTCDay() + 6) % 7],
      count: cards.filter((c) => c.due >= dayStart && c.due < dayEnd).length,
      isToday: i === 0,
    });
  }

  // Mots les plus souvent ratés (pratique).
  const failByLex = new Map<string, number>();
  for (const p of practiceLogs) {
    if (!p.success && p.lexemeId) failByLex.set(p.lexemeId, (failByLex.get(p.lexemeId) ?? 0) + 1);
  }
  const worst: WorstWord[] = [...failByLex.entries()]
    .map(([id, fails]) => ({ lemma: lexById.get(id)?.lemma ?? id, fails }))
    .sort((a, b) => b.fails - a.fails)
    .slice(0, 5);

  // Mot du jour : pioche déterministe dans le palier 1.
  const tier1 = pack.lexemes.filter((l) => l.tier === 1);
  const doy = Math.floor(now / DAY_MS) % 365;
  const wordOfTheDay = tier1.length > 0 ? tier1[doy % tier1.length].lemma : null;

  const cov = byTier[1] && byTier[1].total > 0 ? Math.round((byTier[1].known / byTier[1].total) * 100) : null;

  return {
    due,
    objectiveMinutes: Math.round(due * 0.3),
    coverageTier1: cov,
    forecast7,
    worst,
    wordOfTheDay,
    total: cards.length,
    known,
    mastered,
    streakDays: currentStreak(langReviews.map((r) => r.reviewedAt)),
    weekMinutes: weekByDay.reduce((total, day) => total + day.minutes, 0),
    weekByDay,
    totalReviews: langReviews.length,
    successRate: totalPractice > 0 ? Math.round((successCount / totalPractice) * 100) : null,
    byTier,
  };
}
