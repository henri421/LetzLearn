import { db } from '../db/database';

// Vérification de version : compare l'id de build embarqué avec version.json servi.
// Si différent -> nouvelle version disponible, l'app propose de recharger.

export const BUILD_ID: string = (import.meta.env.VITE_BUILD_ID as string) ?? 'dev';

export interface VersionInfo {
  id: string;
  builtAt: string;
}

export async function fetchRemoteVersion(): Promise<VersionInfo | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?ts=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as VersionInfo;
  } catch {
    return null;
  }
}

export async function isNewerVersionAvailable(): Promise<boolean> {
  const remote = await fetchRemoteVersion();
  if (!remote) return false;
  if (remote.id === BUILD_ID) return false;
  const dismissed = await db.meta.get('update:dismissed');
  return dismissed?.value !== remote.id;
}

export async function dismissUpdate(versionId: string): Promise<void> {
  await db.meta.put({ key: 'update:dismissed', value: versionId });
}
