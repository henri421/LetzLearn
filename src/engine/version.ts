import { db } from '../db/database';

// Vérification de version : compare le build embarqué avec version.json servi.
// Si plus récent -> nouvelle version disponible, l'app propose de recharger.

export const BUILD_ID: string = (import.meta.env.VITE_BUILD_ID as string) ?? 'dev';
export const BUILD_AT: string = (import.meta.env.VITE_BUILD_AT as string) ?? '';

export interface VersionInfo {
  id: string;
  builtAt: string;
}

export function isVersionNewer(remote: VersionInfo, current: VersionInfo): boolean {
  if (remote.id === current.id) return false;
  const remoteTime = Date.parse(remote.builtAt);
  const currentTime = Date.parse(current.builtAt);
  if (Number.isFinite(remoteTime) && Number.isFinite(currentTime) && remoteTime !== currentTime) {
    return remoteTime > currentTime;
  }
  return true;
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
  if (!isVersionNewer(remote, { id: BUILD_ID, builtAt: BUILD_AT })) return false;
  const dismissed = await db.meta.get('update:dismissed');
  return dismissed?.value !== remote.id;
}

export async function dismissUpdate(versionId: string): Promise<void> {
  await db.meta.put({ key: 'update:dismissed', value: versionId });
}
