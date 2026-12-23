import { describe, expect, it } from 'vitest';
import { isVersionNewer, type VersionInfo } from './version';

const current: VersionInfo = {
  id: 'abc1234-2026-12-23T12:00:00.000Z',
  builtAt: '2026-12-23T12:00:00.000Z',
};

describe('isVersionNewer', () => {
  it('ignore la version identique', () => {
    expect(isVersionNewer(current, current)).toBe(false);
  });

  it('détecte une version réellement plus récente', () => {
    expect(isVersionNewer({
      id: 'def5678-2026-12-23T13:00:00.000Z',
      builtAt: '2026-12-23T13:00:00.000Z',
    }, current)).toBe(true);
  });

  it('ne propose pas une ancienne version servie par un cache', () => {
    expect(isVersionNewer({
      id: 'old1234-2026-12-22T12:00:00.000Z',
      builtAt: '2026-12-22T12:00:00.000Z',
    }, current)).toBe(false);
  });

  it('accepte deux builds différents au même horodatage', () => {
    expect(isVersionNewer({ id: 'def5678', builtAt: current.builtAt }, current)).toBe(true);
  });

  it('conserve la comparaison par identifiant si les dates sont illisibles', () => {
    expect(isVersionNewer({ id: 'def5678', builtAt: 'invalide' }, current)).toBe(true);
  });
});
