import type { Lexeme, Pack } from '../schema/pack';
import type { CardState, Skill } from '../db/database';
import { db } from '../db/database';

export interface SessionItem {
  lexeme: Lexeme;
  skill: Skill;
  kind: 'review' | 'new';
}

export function cardId(lexemeId: string, skill: Skill): string {
  return `${lexemeId}#${skill}`;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Session : cartes dues (FSRS) + nouvelles cartes du palier actif, entrelacées.
export async function buildSession(
  pack: Pack,
  lang: string,
  opts: { newPerDay?: number; activeTier?: number } = {},
): Promise<SessionItem[]> {
  const newPerDay = opts.newPerDay ?? 10;
  const activeTier = opts.activeTier ?? 1;
  const now = Date.now();

  const dueCards = await db.cards
    .where('lang')
    .equals(lang)
    .and((c: CardState) => c.due <= now)
    .toArray();
  const lexemeById = new Map(pack.lexemes.map((l) => [l.id, l]));
  const reviewItems: SessionItem[] = [];
  for (const card of dueCards) {
    const lexeme = lexemeById.get(card.lexemeId);
    if (lexeme) reviewItems.push({ lexeme, skill: card.skill, kind: 'review' });
  }

  const existing = new Set((await db.cards.where('lang').equals(lang).keys()) as string[]);
  const newLexemes = pack.lexemes.filter(
    (l) => l.tier <= activeTier && !existing.has(cardId(l.id, 'production')),
  );
  const newItems: SessionItem[] = shuffle(newLexemes).slice(0, newPerDay).map((lexeme) => ({
    lexeme,
    skill: 'production' as Skill,
    kind: 'new',
  }));

  // Entrelacement : une nouvelle carte tous les ~2 cartes dues.
  const items: SessionItem[] = [];
  let r = 0;
  let n = 0;
  while (r < reviewItems.length || n < newItems.length) {
    if (r < reviewItems.length) items.push(reviewItems[r++]);
    if (n < newItems.length && (items.length % 2 === 1 || r >= reviewItems.length)) {
      items.push(newItems[n++]);
    } else if (n < newItems.length && items.length % 3 === 0) {
      items.push(newItems[n++]);
    }
  }
  return items;
}

export async function getOrCreateCard(lexemeId: string, skill: Skill, lang: string) {
  const id = cardId(lexemeId, skill);
  const existing = await db.cards.get(id);
  if (existing) return { cardId: id, state: existing };
  return { cardId: id, state: null, lang };
}
