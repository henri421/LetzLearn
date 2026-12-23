import { describe, expect, it } from 'vitest';
import type { Lexeme, Pack } from '../schema/pack';
import type { Parcours } from '../schema/parcours';
import { buildDictionary, normalizeSearchText, searchDictionary } from './dictionary';

function makeLexeme(
  id: string,
  lemma: string,
  pos: Lexeme['pos'],
  glosses: string[],
  rank: number,
  forms: Lexeme['forms'] = [],
): Lexeme {
  return {
    id,
    lang: 'lb',
    lemma,
    pos,
    senses: glosses.map((gloss_fr) => ({ gloss_fr, register: null })),
    ipa: null,
    cefr: 'A1',
    forms,
    freq: { rank, zipf: null, corpus: null },
    tier: 1,
    examples: [],
    audio: null,
    provenance: { source: 'test', license: 'CC0', url: null },
    status: 'validated',
  };
}

const pack: Pack = {
  schema_version: 1,
  lang: 'lb',
  source_lang: 'fr',
  name: 'Test',
  normalization: {
    lowercase: true,
    fold_diacritics: {},
    punctuation: '',
    accepted_without_diacritics: true,
  },
  lexemes: [
    makeLexeme('sinn', 'sinn', 'VRB', ['être', 'se trouver'], 1),
    makeLexeme('hunn', 'hunn', 'VRB', ['avoir'], 2),
    makeLexeme('kucken', 'kucken', 'VRB', ['regarder'], 3),
    makeLexeme(
      'mann',
      'Mann',
      'SUBST',
      ['homme'],
      4,
      [{ form: 'Männer', features: { kind: 'plural' } }],
    ),
  ],
};

const parcours: Parcours = {
  schema_version: 1,
  lang: 'lb',
  source_lang: 'fr',
  units: [
    {
      id: 'present',
      kind: 'lesson',
      title: 'Présent',
      subtitle: '',
      cefr: 'A1',
      table: {
        headers: ['', 'sinn (être)', 'hunn (avoir)'],
        rows: [
          ['ech', 'sinn', 'hunn'],
          ['du', 'bass', 'hues'],
        ],
      },
    },
    {
      id: 'conditional',
      kind: 'lesson',
      title: 'Conditionnel',
      subtitle: '',
      cefr: 'B1',
      table: {
        headers: ['', 'sinn → wier'],
        rows: [['ech', 'wier']],
      },
    },
    {
      id: 'pronouns',
      kind: 'lesson',
      title: 'Pronoms',
      subtitle: '',
      cefr: 'A1',
      table: {
        headers: ['', 'pronom sujet'],
        rows: [['ech', 'je']],
      },
    },
  ],
};

describe('buildDictionary', () => {
  it('associe les tableaux aux verbes et ignore les autres tableaux', () => {
    const entries = buildDictionary(pack, parcours);
    const sinn = entries.find((entry) => entry.lexeme.id === 'sinn');
    const hunn = entries.find((entry) => entry.lexeme.id === 'hunn');
    const mann = entries.find((entry) => entry.lexeme.id === 'mann');

    expect(sinn?.conjugations.map((table) => table.id)).toEqual(['present:1', 'conditional:1']);
    expect(hunn?.conjugations.map((table) => table.id)).toEqual(['present:2']);
    expect(mann?.conjugations).toEqual([]);
    expect(entries.flatMap((entry) => entry.conjugations)).toHaveLength(3);
  });

  it('fonctionne sans parcours', () => {
    expect(buildDictionary(pack, null).every((entry) => entry.conjugations.length === 0)).toBe(true);
  });
});

describe('searchDictionary', () => {
  const entries = buildDictionary(pack, parcours);

  it('recherche dans les deux sens sans tenir compte de la casse ou des accents', () => {
    expect(searchDictionary(entries, 'KUCKEN')[0].lexeme.id).toBe('kucken');
    expect(searchDictionary(entries, 'regarder')[0].lexeme.id).toBe('kucken');
    expect(searchDictionary(entries, 'etre')[0].lexeme.id).toBe('sinn');
    expect(normalizeSearchText('  Wéi   geet? ')).toBe('wei geet');
  });

  it('retrouve un verbe depuis une forme conjuguée', () => {
    expect(searchDictionary(entries, 'bass')[0].lexeme.id).toBe('sinn');
    expect(searchDictionary(entries, 'wier')[0].lexeme.id).toBe('sinn');
  });

  it('recherche aussi dans les autres formes du lexème', () => {
    expect(searchDictionary(entries, 'Manner')[0].lexeme.id).toBe('mann');
  });

  it('classe les correspondances exactes en premier et respecte la limite', () => {
    expect(searchDictionary(entries, 'sinn')[0].lexeme.id).toBe('sinn');
    expect(searchDictionary(entries, 'n', 2)).toHaveLength(2);
    expect(searchDictionary(entries, '')).toEqual([]);
    expect(searchDictionary(entries, 'introuvable')).toEqual([]);
  });
});
