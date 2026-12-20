import type { Lexeme, Pack } from '../schema/pack';
import type { CardState, Skill } from '../db/database';
import { db } from '../db/database';
import { isMastered, type Card } from './fsrs';

export interface SessionItem {
  lexeme: Lexeme;
  skill: Skill;
  kind: 'review' | 'new' | 'sentence';
  example?: { text: string; fr: string };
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
  // Cartes d'écoute : pour ~1/3 des mots dus avec audio, on ajoute une variante « listening ».
  const listeningReviews: SessionItem[] = [];
  for (const card of dueCards) {
    const lexeme = lexemeById.get(card.lexemeId);
    if (lexeme?.audio?.file && card.skill !== 'listening' && listeningReviews.length * 3 <= reviewItems.length) {
      listeningReviews.push({ lexeme, skill: 'listening', kind: 'review' });
    }
  }
  reviewItems.push(...listeningReviews);
  // Production de phrase : pour les mots bien acquis (maîtrisés) avec un exemple traduit,
  // on ajoute une carte « traduis la phrase en luxembourgeois » (max ~20 % des révisions).
  const sentenceItems: SessionItem[] = [];
  for (const card of dueCards) {
    const lexeme = lexemeById.get(card.lexemeId);
    const fsrs = card.fsrs as Card | undefined;
    if (!lexeme || !fsrs || !isMastered(fsrs)) continue;
    const ex = lexeme.examples.find((e) => e.fr && e.fr_status === 'validated') ?? lexeme.examples.find((e) => e.fr);
    if (ex?.fr && sentenceItems.length * 5 <= reviewItems.length) {
      sentenceItems.push({ lexeme, skill: 'production', kind: 'sentence', example: { text: ex.text, fr: ex.fr } });
    }
  }
  reviewItems.push(...sentenceItems);

  const existing = new Set((await db.cards.where('lang').equals(lang).keys()) as string[]);
  const newLexemes = pack.lexemes.filter(
    (l) => l.tier <= activeTier && !existing.has(cardId(l.id, 'production')),
  );
  const newItems: SessionItem[] = shuffle(newLexemes)
    .slice(0, newPerDay)
    .map((lexeme, i) => ({
      lexeme,
      // ~1/4 des nouveaux mots avec audio commencent en écoute.
      skill: (lexeme.audio?.file && i % 4 === 0 ? 'listening' : 'production') as Skill,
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
