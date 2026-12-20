import { useEffect, useRef, useState } from 'react';
import type { Pack } from '../schema/pack';
import { loadPack } from '../engine/packLoader';
import { db } from '../db/database';
import { loadSettings, saveSettings, type SessionSettings } from '../engine/settings';

interface Props {
  lang: string;
}

const EXPORT_MAX_BYTES = 5 * 1024 * 1024;

export default function Options({ lang }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [settings, setSettings] = useState<SessionSettings | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [offlineProgress, setOfflineProgress] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void (async () => {
      setPack(await loadPack(lang));
      setSettings(await loadSettings(lang));
    })();
  }, [lang]);

  async function updateSettings(patch: Partial<SessionSettings>) {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(lang, patch);
  }

  async function downloadOffline() {
    if (!pack || !('caches' in window) || downloading) return;
    setDownloading(true);
    setOfflineProgress('Préparation…');
    try {
      const urls = new Set<string>();
      for (const l of pack.lexemes.filter((l) => l.tier === 1)) {
        const base = `${import.meta.env.BASE_URL}packs/${pack.lang}-${pack.source_lang}/audio/`;
        if (l.audio?.file) urls.add(base + l.audio.file);
        for (const ex of l.examples) if (ex.audio) urls.add(base + ex.audio);
      }
      const cache = await caches.open('letzlearn-audio');
      const list = [...urls];
      let done = 0;
      let errors = 0;
      for (const u of list) {
        const hit = await cache.match(u);
        if (!hit) {
          const ok = await fetch(u)
            .then((r) => (r.ok ? cache.put(u, r).then(() => true) : Promise.resolve(false)))
            .catch(() => false);
          if (!ok) errors += 1;
        }
        done += 1;
        setOfflineProgress(`${done}/${list.length} audios téléchargés`);
      }
      setOfflineProgress(
        errors === 0
          ? `✓ Terminé — ${done}/${list.length} audios en cache, le palier 1 est disponible hors ligne.`
          : `✓ Terminé — ${done}/${list.length} audios en cache (${errors} échec(s)), le palier 1 est disponible hors ligne.`,
      );
    } catch (e) {
      setOfflineProgress(`Téléchargement interrompu : ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setDownloading(false);
    }
  }

  async function exportJson() {
    const data = {
      exportedAt: new Date().toISOString(),
      cards: await db.cards.toArray(),
      reviewLogs: await db.reviewLogs.toArray(),
      practiceLogs: await db.practiceLogs.toArray(),
      meta: await db.meta.toArray(),
    };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `letzlearn-export-${lang}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Export JSON téléchargé.');
  }

  async function importJson(file: File) {
    try {
      if (file.size > EXPORT_MAX_BYTES) throw new Error('Fichier trop volumineux (max 5 Mo).');
      const data = JSON.parse(await file.text()) as Record<string, unknown>;
      if (!data || typeof data !== 'object' || !Array.isArray(data.cards)) {
        throw new Error('Format non reconnu.');
      }
      if (!window.confirm('Importer ce fichier ? Tes données actuelles seront remplacées.')) {
        setMessage('Import annulé.');
        return;
      }
      await db.transaction('rw', db.cards, db.reviewLogs, db.practiceLogs, db.meta, async () => {
        await db.cards.clear();
        await db.reviewLogs.clear();
        await db.practiceLogs.clear();
        await db.meta.clear();
        await db.cards.bulkPut(data.cards as never[]);
        await db.reviewLogs.bulkPut((data.reviewLogs as never[]) ?? []);
        await db.practiceLogs.bulkPut((data.practiceLogs as never[]) ?? []);
        await db.meta.bulkPut((data.meta as never[]) ?? []);
      });
      setMessage('Import réussi.');
    } catch (e) {
      setMessage(e instanceof Error ? `Import refusé : ${e.message}` : 'Import refusé.');
    }
  }

  if (!settings) return <p>Chargement des options…</p>;

  return (
    <section className="panel">
      <h2>Options</h2>

      <h3 className="section-title">Révision</h3>
      <div className="setting-row">
        <span>Nouvelles cartes / jour</span>
        <div className="segmented">
          {[5, 10, 15, 20].map((n) => (
            <button
              key={n}
              className={settings.newPerDay === n ? 'active' : ''}
              onClick={() => void updateSettings({ newPerDay: n })}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="setting-row">
        <span>Carte ratée revient après (min)</span>
        <div className="segmented">
          {[1, 5, 10, 30].map((n) => (
            <button
              key={n}
              className={settings.againDelayMin === n ? 'active' : ''}
              onClick={() => void updateSettings({ againDelayMin: n })}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="setting-row">
        <span>Durée max de session (min)</span>
        <div className="segmented">
          {[5, 10, 15, 30].map((n) => (
            <button
              key={n}
              className={settings.maxMinutes === n ? 'active' : ''}
              onClick={() => void updateSettings({ maxMinutes: n })}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="setting-row">
        <span>Question suivante auto (quiz)</span>
        <div className="segmented">
          {[0, 1, 2, 3].map((n) => (
            <button
              key={n}
              className={settings.quizNextDelaySec === n ? 'active' : ''}
              onClick={() => void updateSettings({ quizNextDelaySec: n })}
            >
              {n === 0 ? 'manuel' : `${n} s`}
            </button>
          ))}
        </div>
      </div>

      <h3 className="section-title">Hors ligne</h3>
      <div className="io-row">
        <button onClick={() => void downloadOffline()} disabled={downloading}>
          {downloading ? 'Téléchargement en cours…' : 'Télécharger le palier 1 hors ligne'}
        </button>
      </div>
      {offlineProgress && <p className="info">{offlineProgress}</p>}

      <h3 className="section-title">Données</h3>
      <div className="io-row">
        <button onClick={() => void exportJson()}>Exporter mes données (JSON)</button>
        <button onClick={() => fileRef.current?.click()}>Importer un JSON</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importJson(f);
            e.target.value = '';
          }}
        />
      </div>
      {message && <p className="info">{message}</p>}
    </section>
  );
}
