import type { Parcours, Unit } from '../schema/parcours';
import type { Theme } from '../schema/theme';

export function isUnitDone(
  unit: Unit,
  done: string[],
  themes: Theme[],
  themeDone: Record<string, number>,
): boolean {
  if (done.includes(unit.id)) return true;
  if (unit.kind === 'themes' && unit.theme_category) {
    const categoryThemes = themes.filter((theme) => theme.category === unit.theme_category);
    return categoryThemes.length > 0 && categoryThemes.every((theme) => (themeDone[theme.id] ?? 0) > 0);
  }
  return false;
}

export function currentUnit(
  parcours: Parcours,
  done: string[],
  themes: Theme[],
  themeDone: Record<string, number>,
): { unit: Unit; index: number } | null {
  const index = parcours.units.findIndex((unit) => !isUnitDone(unit, done, themes, themeDone));
  return index === -1 ? null : { unit: parcours.units[index], index };
}
