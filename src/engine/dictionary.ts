import type { Lexeme, Pack } from '../schema/pack';
import type { Parcours } from '../schema/parcours';

export interface ConjugationRow {
  pronoun: string;
  form: string;
}

export interface ConjugationTable {
  id: string;
  title: string;
  verbLabel: string;
  rows: ConjugationRow[];
}

export interface DictionaryEntry {
  lexeme: Lexeme;
  conjugations: ConjugationTable[];
}

type TermKind = 'lemma' | 'translation' | 'form';

interface SearchTerm {
  text: string;
  kind: TermKind;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function lemmaFromHeader(header: string): string {
  return header.split('→')[0].replace(/\s*\([^)]*\)/g, '').trim();
}

export function buildDictionary(pack: Pack, parcours: Parcours | null): DictionaryEntry[] {
  const verbs = new Map<string, Lexeme[]>();
  for (const lexeme of pack.lexemes) {
    if (lexeme.pos !== 'VRB') continue;
    const key = normalizeSearchText(lexeme.lemma);
    const matches = verbs.get(key) ?? [];
    matches.push(lexeme);
    verbs.set(key, matches);
  }

  const conjugations = new Map<string, ConjugationTable[]>();
  for (const unit of parcours?.units ?? []) {
    const table = unit.table;
    if (!table) continue;
    for (let column = 1; column < table.headers.length; column += 1) {
      const verbLabel = table.headers[column].trim();
      const matches = verbs.get(normalizeSearchText(lemmaFromHeader(verbLabel))) ?? [];
      const rows = table.rows.flatMap((row) => {
        const pronoun = row[0]?.trim();
        const form = row[column]?.trim();
        return pronoun && form ? [{ pronoun, form }] : [];
      });
      if (rows.length === 0) continue;
      for (const lexeme of matches) {
        const tables = conjugations.get(lexeme.id) ?? [];
        tables.push({
          id: `${unit.id}:${column}`,
          title: unit.title,
          verbLabel,
          rows,
        });
        conjugations.set(lexeme.id, tables);
      }
    }
  }

  return pack.lexemes.map((lexeme) => ({
    lexeme,
    conjugations: conjugations.get(lexeme.id) ?? [],
  }));
}

function searchTerms(entry: DictionaryEntry): SearchTerm[] {
  const { lexeme } = entry;
  const terms: SearchTerm[] = [
    { text: lexeme.lemma, kind: 'lemma' },
    ...lexeme.senses.map((sense) => ({ text: sense.gloss_fr, kind: 'translation' as const })),
    ...lexeme.forms.map((form) => ({ text: form.form, kind: 'form' as const })),
    ...(lexeme.accepted_answers ?? []).map((answer) => ({ text: answer, kind: 'form' as const })),
  ];
  for (const table of entry.conjugations) {
    for (const row of table.rows) {
      terms.push({ text: row.form, kind: 'form' });
    }
  }
  return terms;
}

function termScore(term: string, query: string, kind: TermKind): number | null {
  const offset = kind === 'lemma' ? 0 : kind === 'translation' ? 1 : 2;
  if (term === query) return offset;
  if (term.startsWith(query)) return 3 + offset;
  if (term.includes(query)) return 6 + offset;
  return null;
}

export function searchDictionary(
  entries: DictionaryEntry[],
  rawQuery: string,
  limit = 30,
): DictionaryEntry[] {
  const query = normalizeSearchText(rawQuery);
  if (!query || limit <= 0) return [];

  return entries
    .flatMap((entry) => {
      const scores = searchTerms(entry).flatMap(({ text, kind }) => {
        const score = termScore(normalizeSearchText(text), query, kind);
        return score === null ? [] : [score];
      });
      const score = scores.length > 0 ? Math.min(...scores) : null;
      return score === null ? [] : [{ entry, score }];
    })
    .sort(
      (a, b) =>
        a.score - b.score ||
        a.entry.lexeme.freq.rank - b.entry.lexeme.freq.rank ||
        a.entry.lexeme.lemma.localeCompare(b.entry.lexeme.lemma),
    )
    .slice(0, limit)
    .map(({ entry }) => entry);
}
