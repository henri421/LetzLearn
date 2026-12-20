import { describe, expect, it } from 'vitest';
import type { Parcours, Unit } from '../schema/parcours';
import type { Theme } from '../schema/theme';
import { currentUnit, isUnitDone } from './parcoursProgress';

function lesson(id: string): Unit {
  return { id, kind: 'lesson', title: id, subtitle: '', cefr: 'A1' };
}

function themeUnit(id: string, category: string): Unit {
  return { id, kind: 'themes', title: id, subtitle: '', theme_category: category, cefr: 'A1' };
}

function theme(id: string, category: string): Theme {
  return {
    id,
    category,
    title: id,
    context: '',
    cefr: 'A1',
    word_ids: [],
    key_phrases: [],
    dialogue: { nodes: [] },
    provenance: { source: 'test', license: 'CC0', url: null },
    status: 'validated',
  };
}

function parcours(units: Unit[]): Parcours {
  return { schema_version: 1, lang: 'lb', source_lang: 'fr', units };
}

describe('isUnitDone', () => {
  it('reconnaît une unité explicitement terminée', () => {
    expect(isUnitDone(lesson('introduction'), ['introduction'], [], {})).toBe(true);
  });

  it('exige que tous les thèmes de la catégorie soient terminés', () => {
    const unit = themeUnit('salutations', 'bases');
    const themes = [theme('bonjour', 'bases'), theme('presentation', 'bases')];

    expect(isUnitDone(unit, [], themes, { bonjour: 1 })).toBe(false);
    expect(isUnitDone(unit, [], themes, { bonjour: 1, presentation: 1 })).toBe(true);
  });

  it("ne termine pas une unité sans thème dans sa catégorie", () => {
    expect(isUnitDone(themeUnit('vide', 'absente'), [], [], {})).toBe(false);
  });
});

describe('currentUnit', () => {
  it('retourne la première unité non terminée', () => {
    const units = [lesson('introduction'), lesson('prononciation'), lesson('present')];
    const result = currentUnit(parcours(units), ['introduction'], [], {});

    expect(result).toEqual({ unit: units[1], index: 1 });
  });

  it('utilise aussi la progression des thèmes', () => {
    const units = [themeUnit('salutations', 'bases'), lesson('present')];
    const themes = [theme('bonjour', 'bases')];

    expect(currentUnit(parcours(units), [], themes, { bonjour: 1 })).toEqual({ unit: units[1], index: 1 });
  });

  it("retourne null quand tout le parcours est terminé", () => {
    const units = [lesson('introduction'), lesson('present')];

    expect(currentUnit(parcours(units), ['introduction', 'present'], [], {})).toBeNull();
  });
});
