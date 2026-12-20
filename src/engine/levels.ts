// Niveaux CECR affichés sur les thèmes et les unités du parcours (pas sur les mots).
export const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function levelRankMacro(cefr: string | null | undefined): number {
  if (!cefr) return 99;
  const i = LEVEL_ORDER.indexOf(cefr.replace(/\.\d$/, ''));
  return i === -1 ? 99 : i;
}
