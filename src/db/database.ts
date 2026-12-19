import Dexie, { type Table } from 'dexie';

// Carte FSRS = lexeme × compétence (production FR→cible, reconnaissance cible→FR, écoute).
// Seuls les exercices de rappel actif notent FSRS.
export type Skill = 'production' | 'recognition' | 'listening';

export interface CardState {
  cardId: string; // `${lexemeId}#${skill}`
  lexemeId: string;
  skill: Skill;
  lang: string;
  fsrs: unknown; // état interne ts-fsrs (Card)
  due: number; // timestamp
  lastRating: number | null;
  updatedAt: number;
}

export interface ReviewLog {
  id?: number;
  cardId: string;
  reviewedAt: number;
  rating: 1 | 2 | 3 | 4; // Again, Hard, Good, Easy
  stateBefore: string;
  stateAfter: string;
  scheduledDays: number;
  elapsedMs: number;
}

// Journal de pratique : QCM, ordre de mots, dialogues (ne modifient pas l'état FSRS).
export interface PracticeLog {
  id?: number;
  at: number;
  lang: string;
  lexemeId: string | null;
  exerciseType: string;
  success: boolean;
  elapsedMs: number;
}

export interface MetaEntry {
  key: string; // ex. `lang:${lang}:settings`, `activeLang`
  value: unknown;
}

export class LetzLearnDB extends Dexie {
  cards!: Table<CardState, string>;
  reviewLogs!: Table<ReviewLog, number>;
  practiceLogs!: Table<PracticeLog, number>;
  meta!: Table<MetaEntry, string>;

  constructor() {
    super('letzlearn');
    this.version(1).stores({
      cards: 'cardId, lexemeId, lang, due',
      reviewLogs: '++id, cardId, reviewedAt',
      practiceLogs: '++id, at, lang, lexemeId',
      meta: 'key',
    });
  }
}

export const db = new LetzLearnDB();
