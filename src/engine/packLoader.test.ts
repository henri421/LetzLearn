import { describe, expect, it } from 'vitest';
import type { Pack } from '../schema/pack';
import { audioUrl } from './packLoader';

const pack = { lang: 'de', source_lang: 'fr' } as Pack;

describe('audioUrl', () => {
  it('retourne null sans fichier', () => {
    expect(audioUrl(pack, null)).toBeNull();
  });

  it('encode les espaces tout en conservant les deux-points des fichiers Commons', () => {
    expect(audioUrl(pack, 'File:LL-Q188 (deu)-Natschoba-haben.wav')).toBe(
      `${import.meta.env.BASE_URL}packs/de-fr/audio/File:LL-Q188%20(deu)-Natschoba-haben.wav`,
    );
  });

  it('protège les caractères réservés sans casser les sous-dossiers', () => {
    expect(audioUrl(pack, 'dossier/son #1?.ogg')).toBe(
      `${import.meta.env.BASE_URL}packs/de-fr/audio/dossier/son%20%231%3F.ogg`,
    );
  });
});
