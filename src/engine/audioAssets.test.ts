import { closeSync, openSync, readFileSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Pack } from '../schema/pack';

const PACK_DIRECTORIES = ['de-fr', 'en-fr', 'lb-fr'] as const;

describe.each(PACK_DIRECTORIES)('audios du paquet %s', (directory) => {
  it('tous les fichiers référencés sont présents et au bon format', () => {
    const root = join('public', 'packs', directory);
    const pack = JSON.parse(readFileSync(join(root, 'pack.json'), 'utf8')) as Pack;
    const references = new Set<string>();
    for (const lexeme of pack.lexemes) {
      if (lexeme.audio?.file) references.add(lexeme.audio.file);
      for (const example of lexeme.examples) {
        if (example.audio) references.add(example.audio);
      }
    }

    const problems: string[] = [];
    for (const reference of references) {
      try {
        const descriptor = openSync(join(root, 'audio', reference), 'r');
        const bytes = new Uint8Array(4);
        let bytesRead = 0;
        try {
          bytesRead = readSync(descriptor, bytes, 0, 4, 0);
        } finally {
          closeSync(descriptor);
        }
        const magic = String.fromCharCode(...bytes.subarray(0, bytesRead));
        const expected = reference.endsWith('.wav') ? 'RIFF' : 'OggS';
        if (magic !== expected) problems.push(`${reference}: format ${magic || 'vide'} au lieu de ${expected}`);
      } catch {
        problems.push(`${reference}: fichier absent ou illisible`);
      }
    }

    expect(references.size).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
});
