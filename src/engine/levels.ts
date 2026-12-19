import type { Lexeme, Pack } from '../schema/pack';

const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function levelRankMacro(cefr: string | null | undefined): number {
  if (!cefr) return 99;
  const i = LEVEL_ORDER.indexOf(cefr.replace(/\.\d$/, ''));
  return i === -1 ? 99 : i;
}

// Niveau estimé d'un lexème (niveau macro, ex. A1, B2).
export function lexemeLevel(lex: Lexeme): string {
  return lex.cefr?.replace(/\.\d$/, '') ?? '—';
}

// Niveau estimé d'un thème = niveau le plus bas de ses mots liés.
export function themeLevel(pack: Pack, wordIds: string[]): string {
  const levels = wordIds
    .map((id) => pack.lexemes.find((l) => l.id === id))
    .filter((l): l is Lexeme => !!l)
    .map((l) => l.cefr)
    .filter((c): c is string => !!c);
  if (levels.length === 0) return '—';
  return levels.sort((a, b) => levelRankMacro(a) - levelRankMacro(b))[0].replace(/\.\d$/, '');
}
