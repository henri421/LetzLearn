import { describe, expect, it } from 'vitest';
import { themePackSchema, validateThemePack } from './theme';

const doc = {
  schema_version: 1,
  lang: 'lb',
  source_lang: 'fr',
  themes: [
    {
      id: 'theme-cafe',
      category: 'Vie quotidienne',
      cefr: 'A1',
      title: 'Une première rencontre au café',
      context: 'Tu croises une connaissance.',
      word_ids: ['lb:lod:moien1'],
      key_phrases: [{ lb: 'Wéi geet et?', fr: 'Comment ça va ?' }],
      dialogue: {
        nodes: [
          {
            id: 'n1',
            speaker: 'A',
            text_lb: 'Moien!',
            text_fr: 'Salut !',
            choices: [{ text_lb: 'Gutt, merci.', text_fr: 'Bien, merci.' }],
          },
        ],
      },
      provenance: { source: 'projet-manuel', license: 'All rights reserved', url: null },
      status: 'validated',
    },
  ],
};

describe('themePackSchema', () => {
  it('valide un paquet de thèmes conforme', () => {
    const parsed = validateThemePack(doc);
    expect(parsed.themes[0].dialogue.nodes[0].choices?.[0].text_lb).toBe('Gutt, merci.');
  });

  it('rejette un nœud sans texte luxembourgeois', () => {
    const bad = JSON.parse(JSON.stringify(doc));
    bad.themes[0].dialogue.nodes[0].text_lb = '';
    expect(() => themePackSchema.parse(bad)).toThrow();
  });

  it('rejette une mauvaise version de schéma', () => {
    const bad = JSON.parse(JSON.stringify(doc));
    bad.schema_version = 2;
    expect(() => themePackSchema.parse(bad)).toThrow();
  });
});
