import { describe, expect, it } from 'vitest';
import { parseSettingValue } from './settings';

describe('parseSettingValue', () => {
  it('accepte une valeur libre dans les limites', () => {
    expect(parseSettingValue('37', 1, 200)).toBe(37);
  });

  it('borde et arrondit la valeur saisie', () => {
    expect(parseSettingValue('0', 1, 200)).toBe(1);
    expect(parseSettingValue('250', 1, 200)).toBe(200);
    expect(parseSettingValue('7.6', 1, 200)).toBe(8);
  });

  it('refuse une valeur vide pour permettre la saisie sans saut de valeur', () => {
    expect(parseSettingValue('', 1, 200)).toBeNull();
    expect(parseSettingValue('   ', 1, 200)).toBeNull();
  });

  it('refuse une valeur non numérique', () => {
    expect(parseSettingValue('abc', 1, 200)).toBeNull();
  });
});
