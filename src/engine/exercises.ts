import type { Lexeme, Pack } from '../schema/pack';

// Générateurs déterministes d'exercices à partir du paquet (build/import-time ou runtime simple).

export interface QuizQuestion {
  lexeme: Lexeme;
  options: string[]; // 1 bonne réponse + 3 distracteurs
  answerIndex: number;
}

export function makeQuizQuestion(pack: Pack, lexeme: Lexeme, rng: () => number = Math.random): QuizQuestion {
  const answer = lexeme.senses[0].gloss_fr;
  const samePos = pack.lexemes.filter((l) => l.id !== lexeme.id && l.pos === lexeme.pos);
  const pool = samePos.length >= 3 ? samePos : pack.lexemes.filter((l) => l.id !== lexeme.id);
  const distractors: string[] = [];
  const used = new Set<string>([answer]);
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  for (const l of shuffled) {
    const g = l.senses[0].gloss_fr;
    if (!used.has(g)) {
      used.add(g);
      distractors.push(g);
    }
    if (distractors.length === 3) break;
  }
  const options = [answer, ...distractors];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { lexeme, options, answerIndex: options.indexOf(answer) };
}

export interface ClozeExercise {
  lexeme: Lexeme;
  prompt: string; // phrase avec ___ à la place du lemme
  answer: string;
  fullSentence: string; // phrase complète en langue cible
  translation: string; // traduction FR de la phrase
  note?: string; // explication pédagogique
}

export function makeCloze(lexeme: Lexeme): ClozeExercise | null {
  const ex = lexeme.examples.find((e) =>
    new RegExp(`(^|\\s)${escapeRegExp(lexeme.lemma.toLowerCase())}(\\s|$|[,.;:!?])`, 'i').test(e.text),
  );
  if (!ex) return null;
  const re = new RegExp(escapeRegExp(lexeme.lemma), 'i');
  return {
    lexeme,
    prompt: ex.text.replace(re, '___'),
    answer: lexeme.lemma,
    fullSentence: ex.text,
    translation: ex.fr,
    note: ex.note,
  };
}

export interface WordOrderExercise {
  lexeme: Lexeme;
  tokens: string[]; // tokens mélangés
  solution: string[];
  fullSentence: string; // phrase complète en langue cible
  translation: string; // traduction FR de la phrase
  note?: string; // explication pédagogique
}

export function makeWordOrder(lexeme: Lexeme, rng: () => number = Math.random): WordOrderExercise | null {
  const ex = lexeme.examples.find((e) => e.text.split(/\s+/).length >= 4);
  if (!ex) return null;
  const solution = ex.text.split(/\s+/);
  const tokens = [...solution];
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tokens[i], tokens[j]] = [tokens[j], tokens[i]];
  }
  return {
    lexeme,
    tokens,
    solution,
    fullSentence: ex.text,
    translation: ex.fr,
    note: ex.note,
  };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
