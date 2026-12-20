export interface Segment {
  text: string;
  match: boolean;
}

function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function highlightLemma(sentence: string, lemma: string): Segment[] {
  const target = fold(lemma.trim());
  if (!target) return [{ text: sentence, match: false }];

  const parts = sentence.split(/(\p{L}+)/u);
  const isWord = (part: string) => /^\p{L}+$/u.test(part);
  let index = parts.findIndex((part) => isWord(part) && fold(part) === target);

  if (index === -1 && target.length >= 3) {
    index = parts.findIndex((part) => isWord(part) && fold(part).startsWith(target));
  }

  if (index === -1) return [{ text: sentence, match: false }];

  return parts
    .map((part, i) => ({ text: part, match: i === index }))
    .filter((segment) => segment.text.length > 0);
}
