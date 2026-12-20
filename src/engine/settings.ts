import { db } from '../db/database';

export interface SessionSettings {
  newPerDay: number; // nouvelles cartes par jour (5-20)
  againDelayMin: number; // délai de réapparition d'une carte notée Again (minutes)
  maxMinutes: number; // plafond de durée de session (plan v2 : 10 min)
  quizNextDelaySec: number; // délai auto avant la question suivante du quiz (0 = manuel)
}

export const DEFAULT_SETTINGS: SessionSettings = {
  newPerDay: 10,
  againDelayMin: 5,
  maxMinutes: 10,
  quizNextDelaySec: 0,
};

export async function loadSettings(lang: string): Promise<SessionSettings> {
  const entry = await db.meta.get(`settings:${lang}`);
  return { ...DEFAULT_SETTINGS, ...((entry?.value as Partial<SessionSettings>) ?? {}) };
}

export async function saveSettings(lang: string, patch: Partial<SessionSettings>): Promise<void> {
  const current = await loadSettings(lang);
  await db.meta.put({ key: `settings:${lang}`, value: { ...current, ...patch } });
}
