import type { Pack } from '../schema/pack';
import { db } from '../db/database';
import { isKnown, isMastered, type Card } from './fsrs';

export interface LangStats {
  due: number;
  total: number;
  known: number;
  mastered: number;
  byTier: Record<number, { total: number; known: number; mastered: number }>;
}

export async function computeStats(pack: Pack, lang: string): Promise<LangStats> {
  const now = Date.now();
  const cards = await db.cards.where('lang').equals(lang).toArray();
  const byTier: Record<number, { total: number; known: number; mastered: number }> = {};
  for (const l of pack.lexemes) {
    if (!byTier[l.tier]) byTier[l.tier] = { total: 0, known: 0, mastered: 0 };
    byTier[l.tier].total += 1;
  }
  let due = 0;
  let known = 0;
  let mastered = 0;
  for (const c of cards) {
    if (c.due <= now) due += 1;
    const card = c.fsrs as Card;
    if (isKnown(card, new Date(now))) {
      known += 1;
      const tier = pack.lexemes.find((l) => l.id === c.lexemeId)?.tier;
      if (tier && byTier[tier]) byTier[tier].known += 1;
    }
    if (isMastered(card)) {
      mastered += 1;
      const tier = pack.lexemes.find((l) => l.id === c.lexemeId)?.tier;
      if (tier && byTier[tier]) byTier[tier].mastered += 1;
    }
  }
  return { due, total: cards.length, known, mastered, byTier };
}
