import { describe, expect, it } from 'vitest';
import type { Lexeme, Pack } from '../schema/pack';
import { makeCloze, makeQuizQuestion, makeWordOrder } from './exercises';

function lexeme(partial: Partial<Lexeme>): Lexeme {
  return {
    id: 'lb:lod:test1',
    lang: 'lb',
    lemma: 'hunn',
    pos: 'VRB',
    senses: [{ gloss_fr: 'avoir', register: null }],
    ipa: null,
    accepted_answers: [],
    cefr: 'A1',
    forms: [],
    freq: { rank: 1, zipf: null, corpus: 'test' },
    tier: 1,
    examples: [],
    audio: null,
    provenance: { source: 'LOD', license: 'CC0-1.0', url: 'https://lod.lu' },
    status: 'validated',
    ...partial,
  };
}

const pack: Pack = {
  schema_version: 1,
  lang: 'lb',
  source_lang: 'fr',
  name: 'test',
  lexemes: [
    lexeme({}),
    lexeme({ id: 'lb:lod:test2', lemma: 'sinn', senses: [{ gloss_fr: 'être', register: null }] }),
    lexeme({ id: 'lb:lod:test3', lemma: 'goen', senses: [{ gloss_fr: 'aller', register: null }] }),
    lexeme({ id: 'lb:lod:test4', lemma: 'kommen', senses: [{ gloss_fr: 'venir', register: null }] }),
  ],
  normalization: {
    lowercase: true,
    fold_diacritics: { ë: 'e' },
    punctuation: ' .,;:!?',
    accepted_without_diacritics: true,
  },
};

describe('makeQuizQuestion', () => {
  it('produit 4 options dont la bonne réponse', () => {
    const q = makeQuizQuestion(pack, pack.lexemes[0]);
    expect(q.options).toHaveLength(4);
    expect(q.options[q.answerIndex]).toBe('avoir');
    expect(new Set(q.options).size).toBe(4);
  });
});

describe('makeCloze', () => {
  it('masque le lemme dans un exemple', () => {
    const l = lexeme({ examples: [{ text: 'Mir hunn Zäit', fr: '', fr_status: 'draft', audio: null }] });
    const c = makeCloze(l);
    expect(c).not.toBeNull();
    expect(c!.prompt).toBe('Mir ___ Zäit');
    expect(c!.answer).toBe('hunn');
  });

  it('retourne null sans exemple contenant le lemme', () => {
    const l = lexeme({ lemma: 'hunn', examples: [{ text: 'Moien', fr: '', fr_status: 'draft', audio: null }] });
    expect(makeCloze(l)).toBeNull();
  });
});

describe('makeWordOrder', () => {
  it('mélange les tokens en conservant la solution', () => {
    const l = lexeme({
      examples: [{ text: 'Ech kommen muer zeréck', fr: '', fr_status: 'draft', audio: null }],
    });
    const w = makeWordOrder(l);
    expect(w).not.toBeNull();
    expect([...w!.tokens].sort()).toEqual([...w!.solution].sort());
    expect(w!.solution.join(' ')).toBe('Ech kommen muer zeréck');
  });
});
