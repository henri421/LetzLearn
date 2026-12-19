import { createEmptyCard, FSRS, generatorParameters, type Card, type Grade } from 'ts-fsrs';

// Enveloppe autour de ts-fsrs 5.4 (FSRS-6, version épinglée via package.json).
// Une seule mise à jour FSRS par carte et par jour : l'appelant vérifie `due`.

const params = generatorParameters({});
const scheduler = new FSRS(params);

export function newCard(now: Date = new Date()): Card {
  return createEmptyCard(now);
}

export function schedule(card: Card, grade: Grade, now: Date = new Date()) {
  const result = scheduler.next(card, now, grade);
  return { card: result.card, log: result.log };
}

export function predictedRetention(card: Card, now: Date = new Date()): number {
  return scheduler.get_retrievability(card, now, false);
}

export function isMastered(card: Card): boolean {
  // « Maîtrisé » = stabilité > 21 jours (décision plan v2, FSRS seul).
  return card.stability > 21;
}

export function isKnown(card: Card, now: Date = new Date()): boolean {
  // « Connu » = rétention prédite aujourd'hui ≥ 0,9.
  return predictedRetention(card, now) >= 0.9;
}

export { params, type Card, type Grade };
