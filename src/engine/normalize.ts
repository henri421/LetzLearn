import type { Normalization } from '../schema/types';

// Normalisation de la saisie selon la table du paquet de langue actif.
// Ex. luxembourgeois : ë/é/ä repliés, ponctuation ignorée, casse ignorée.

function stripPunctuation(text: string, norm: Normalization): string {
  const punct = norm.punctuation
    .split('')
    .filter((c) => c !== ' ' && c !== '\t')
    .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('');
  if (punct.length === 0) return text;
  return text.replace(new RegExp(`[${punct}]`, 'g'), '');
}

export function normalizeInput(raw: string, norm: Normalization): string {
  let out = raw;
  if (norm.lowercase) {
    out = out.toLowerCase();
  }
  for (const [from, to] of Object.entries(norm.fold_diacritics)) {
    out = out.split(from).join(to);
  }
  out = stripPunctuation(out, norm);
  return out.replace(/\s+/g, ' ').trim();
}

export function answersMatch(input: string, expected: string, norm: Normalization): boolean {
  return normalizeInput(input, norm) === normalizeInput(expected, norm);
}

// Casse + ponctuation seulement, sans replier les diacritiques.
function lightNormalize(raw: string, norm: Normalization): string {
  const out = norm.lowercase ? raw.toLowerCase() : raw;
  return stripPunctuation(out, norm).replace(/\s+/g, ' ').trim();
}

export function isDiacriticFreeMatch(input: string, expected: string, norm: Normalization): boolean {
  if (!norm.accepted_without_diacritics) return false;
  if (input === expected) return false;
  if (!answersMatch(input, expected, norm)) return false;
  // Vrai seulement si la réponse attendue contient des diacritiques absents de la saisie.
  return lightNormalize(input, norm) === normalizeInput(expected, norm) &&
    lightNormalize(expected, norm) !== normalizeInput(expected, norm);
}

export function answersMatchAny(input: string, accepted: string[], norm: Normalization): boolean {
  return accepted.some((a) => answersMatch(input, a, norm));
}
