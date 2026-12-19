import type { Normalization } from '../schema/types';
import { normalizeInput } from './normalize';

export type PronunciationVerdict = 'exact' | 'close' | 'miss';

// Compare une transcription à la forme attendue (normalisées toutes deux).
export function scorePronunciation(
  transcript: string,
  expected: string,
  norm: Normalization,
): PronunciationVerdict {
  const t = normalizeInput(transcript, norm);
  const e = normalizeInput(expected, norm);
  if (!t || !e) return 'miss';
  if (t === e) return 'exact';
  if (levenshtein(t, e) <= Math.max(1, Math.floor(e.length / 3))) return 'close';
  return 'miss';
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}
