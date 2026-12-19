import type { Pack } from '../schema/pack';
import { db } from '../db/database';
import { isKnown, isMastered, type Card } from './fsrs';

export interface LevelStat {
  total: number;
  known: number;
  mastered: number;
}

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
  byLevel: Record<string, LevelStat>; // ex. "A1.1", "A1.2", ..., "C2"
}

const LEVEL_ORDER = ['A1.1', 'A1.2', 'A2.1', 'A2.2', 'B1.1', 'B1.2', 'B2.1', 'B2.2', 'C1.1', 'C1.2', 'C2'];

// Un niveau macro (A1, A2...) est découpé en deux sous-niveaux (.1/.2) par rang de fréquence.
export function subLevel(cefr: string | null, rankInLevel: number, countInLevel: number): string {
  if (!cefr) return '—';
  if (cefr === 'C2') return 'C2';
  const half = Math.ceil(countInLevel / 2);
  return `${cefr}.${rankInLevel <= half ? 1 : 2}`;
}

export function levelRank(level: string): number {
  const i = LEVEL_ORDER.indexOf(level);
  return i === -1 ? 99 : i;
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
  const weekAgo = now - 7 * 86_400_000;
  const cards = await db.cards.where('lang').equals(lang).toArray();
  const reviewLogs = (await db.reviewLogs.toArray()).filter((r) => r.cardId.startsWith(`${lang}:`));
  const practiceLogs = await db.practiceLogs.where('lang').equals(lang).toArray();

  const byTier: Record<number, { total: number; known: number; mastered: number }> = {};
  for (const l of pack.lexemes) {
    if (!byTier[l.tier]) byTier[l.tier] = { total: 0, known: 0, mastered: 0 };
    byTier[l.tier].total += 1;
  }

  // Niveaux CECR : regrouper les lexèmes par niveau macro, découper en sous-niveaux (.1/.2),
  // et mémoriser le sous-niveau de chaque lexème pour la boucle des cartes.
  const byLevel: Record<string, LevelStat> = {};
  const levelOf = new Map<string, string>();
  const byMacro = new Map<string, typeof pack.lexemes>();
  for (const l of pack.lexemes) {
    if (!l.cefr) continue;
    if (!byMacro.has(l.cefr)) byMacro.set(l.cefr, []);
    byMacro.get(l.cefr)!.push(l);
  }
  for (const [macro, list] of byMacro) {
    const sorted = [...list].sort((a, b) => a.freq.rank - b.freq.rank);
    sorted.forEach((l, i) => {
      const sub = subLevel(macro, i + 1, sorted.length);
      if (!byLevel[sub]) byLevel[sub] = { total: 0, known: 0, mastered: 0 };
      byLevel[sub].total += 1;
      levelOf.set(l.id, sub);
    });
  }

  let due = 0;
  let known = 0;
  let mastered = 0;
  const lexById = new Map(pack.lexemes.map((l) => [l.id, l]));
  for (const c of cards) {
    if (c.due <= now) due += 1;
    const card = c.fsrs as Card;
    const lex = lexById.get(c.lexemeId);
    const sub = levelOf.get(c.lexemeId);
    if (isKnown(card, new Date(now))) {
      known += 1;
      const t = lex?.tier;
      if (t && byTier[t]) byTier[t].known += 1;
      if (sub && byLevel[sub]) byLevel[sub].known += 1;
    }
    if (isMastered(card)) {
      mastered += 1;
      const t = lex?.tier;
      if (t && byTier[t]) byTier[t].mastered += 1;
      if (sub && byLevel[sub]) byLevel[sub].mastered += 1;
    }
  }

  const langReviews = reviewLogs;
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
    byLevel,
  };
}
