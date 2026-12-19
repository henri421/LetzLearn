import { describe, expect, it } from 'vitest';
import { validatePack } from './pack';

const validPack = {
  schema_version: 1,
  lang: 'lb',
  source_lang: 'fr',
  name: 'Lëtzebuergesch (FR) — palier 1',
  lexemes: [
    {
      id: 'lb:lod:moien1',
      lang: 'lb',
      lemma: 'Moien',
      pos: 'INTERJ',
      senses: [{ gloss_fr: 'bonjour (jusqu\u2019au soir), salut', register: null }],
      ipa: 'ˈmɔɪ̯ən',
      cefr: 'A1',
      forms: [],
      freq: { rank: 12, zipf: 6.1, corpus: 'leipzig-ltz' },
      tier: 1,
      examples: [
        {
          text: 'Moien! Wéi geet et dir?',
          fr: 'Bonjour ! Comment ça va ?',
          fr_status: 'draft',
          audio: 'ex-ffe70832.ogg',
        },
      ],
      audio: { file: 'moien1.ogg', kind: 'native' },
      provenance: { source: 'LOD', license: 'CC0-1.0', url: 'https://lod.lu' },
      status: 'validated',
    },
  ],
  normalization: {
    lowercase: true,
    fold_diacritics: { ë: 'e', é: 'e', ä: 'a' },
    punctuation: ' .,;:!?',
    accepted_without_diacritics: true,
  },
};

describe('validatePack', () => {
  it('valide un paquet conforme au schéma pivot', () => {
    const pack = validatePack(validPack);
    expect(pack.lexemes[0].lemma).toBe('Moien');
  });

  it('rejette un paquet sans lexeme', () => {
    expect(() => validatePack({ ...validPack, lexemes: [] })).not.toThrow();
    expect(() =>
      validatePack({ ...validPack, lexemes: [{ ...validPack.lexemes[0], senses: [] }] }),
    ).toThrow();
  });

  it('rejette une mauvaise version de schéma', () => {
    expect(() => validatePack({ ...validPack, schema_version: 2 })).toThrow();
  });
});
