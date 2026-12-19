import { validatePack, type Pack } from '../schema/pack';

const cache = new Map<string, Pack>();
const BASE = import.meta.env.BASE_URL;

export async function loadPack(lang: string, sourceLang = 'fr'): Promise<Pack> {
  const key = `${lang}-${sourceLang}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const res = await fetch(`${BASE}packs/${key}/pack.json`);
  if (!res.ok) {
    throw new Error(`Paquet introuvable pour ${key} (HTTP ${res.status})`);
  }
  const pack = validatePack(await res.json());
  cache.set(key, pack);
  return pack;
}

export function audioUrl(pack: Pack, file: string | null): string | null {
  if (!file) return null;
  return `${import.meta.env.BASE_URL}packs/${pack.lang}-${pack.source_lang}/audio/${file}`;
}
