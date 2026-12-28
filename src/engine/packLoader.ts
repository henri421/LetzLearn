import { validatePack, type Pack } from '../schema/pack';

const cache = new Map<string, Pack>();
const BASE = import.meta.env.BASE_URL;

function normKey(s: string): string {
  return s.replace(/\s+/g, ' ').replace(/’/g, "'").trim().replace(/[.,;:!?]$/, '').toLowerCase();
}

export async function loadPack(lang: string, sourceLang = 'fr'): Promise<Pack> {
  const key = `${lang}-${sourceLang}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const res = await fetch(`${BASE}packs/${key}/pack.json`);
  if (!res.ok) {
    throw new Error(`Paquet introuvable pour ${key} (HTTP ${res.status})`);
  }
  const pack = validatePack(await res.json());
  // Traductions FR cumulatives des exemples (fichier séparé, statut draft tant que non relu).
  try {
    const tRes = await fetch(`${BASE}packs/${key}/examples_fr.json`);
    if (tRes.ok) {
      const t = (await tRes.json()) as {
        examples_fr?: Record<string, Record<string, { fr: string; status: string; note?: string }>>;
      };
      for (const lex of pack.lexemes) {
        const byText = t.examples_fr?.[lex.id];
        if (!byText) continue;
        for (const ex of lex.examples) {
          const key = ex.text.trim();
          const tr = byText[key] ?? byText[Object.keys(byText).find((k) => normKey(k) === normKey(key)) ?? ''];
          if (tr) {
            ex.fr = tr.fr;
            ex.fr_status = tr.status === 'validated' ? 'validated' : 'draft';
            if (tr.note) ex.note = tr.note;
          }
        }
      }
    }
  } catch {
    // traductions absentes : on continue sans
  }
  cache.set(key, pack);
  return pack;
}

export function audioUrl(pack: Pack, file: string | null): string | null {
  if (!file) return null;
  const encodedFile = file
    .split('/')
    .map((part) => encodeURIComponent(part).replace(/%3A/gi, ':'))
    .join('/');
  return `${import.meta.env.BASE_URL}packs/${pack.lang}-${pack.source_lang}/audio/${encodedFile}`;
}
