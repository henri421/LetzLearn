import type { Pack } from '../schema/pack';
import { db } from '../db/database';
import { isKnown, isMastered, type Card } from './fsrs';

export interface LangStats {
  due: number;
  total: number;
  known: number;
  mastered: number;
  streakDays: number;
  weekMinutes: number;
  totalReviews: number;
  successRate: number | null;
  byTier: Record<number, { total: number; known: number; mastered: number }>;
}

function distinctDays(timestamps: number[]): number[] {
  const days = new Set(timestamps.map((t) => new Date(t).toDateString()));
  return [...days].sort();
}

function currentStreak(timestamps: number[]): number {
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
  const weekAgo = now - 7 * 86_400_000;
  const cards = await db.cards.where('lang').equals(lang).toArray();
  const reviewLogs = await db.reviewLogs.toArray();
  const practiceLogs = await db.practiceLogs.where('lang').equals(lang).toArray();

  const byTier: Record<number, { total: number; known: number; mastered: number }> = {};
  for (const l of pack.lexemes) {
    if (!byTier[l.tier]) byTier[l.tier] = { total: 0, known: 0, mastered: 0 };
    byTier[l.tier].total += 1;
  }
  let due = 0;
  let known = 0;
  let mastered = 0;
  const tierOf = new Map(pack.lexemes.map((l) => [l.id, l.tier]));
  for (const c of cards) {
    if (c.due <= now) due += 1;
    const card = c.fsrs as Card;
    if (isKnown(card, new Date(now))) {
      known += 1;
      const t = tierOf.get(c.lexemeId);
      if (t && byTier[t]) byTier[t].known += 1;
    }
    if (isMastered(card)) {
      mastered += 1;
      const t = tierOf.get(c.lexemeId);
      if (t && byTier[t]) byTier[t].mastered += 1;
    }
  }

  const langReviews = reviewLogs.filter((r) => r.cardId.startsWith(`${lang}:`));
  const weekMs =
    reviewLogs.filter((r) => r.reviewedAt >= weekAgo).reduce((s, r) => s + r.elapsedMs, 0) +
    practiceLogs.filter((p) => p.at >= weekAgo).reduce((s, p) => s + p.elapsedMs, 0);
  const totalPractice = practiceLogs.length;
  const successCount = practiceLogs.filter((p) => p.success).length;

  return {
    due,
    total: cards.length,
    known,
    mastered,
    streakDays: currentStreak(langReviews.map((r) => r.reviewedAt)),
    weekMinutes: Math.round(weekMs / 60_000),
    totalReviews: langReviews.length,
    successRate: totalPractice > 0 ? Math.round((successCount / totalPractice) * 100) : null,
    byTier,
  };
}
