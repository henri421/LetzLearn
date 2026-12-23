import { useEffect, useId, useRef, useState } from 'react';
import type { Pack } from '../schema/pack';
import { audioUrl, loadPack } from '../engine/packLoader';
import { db } from '../db/database';
import { loadSettings, parseSettingValue, saveSettings, type SessionSettings } from '../engine/settings';

interface Props {
  lang: string;
}

const EXPORT_MAX_BYTES = 5 * 1024 * 1024;


interface NumberSettingProps {
  label: string;
  presets: number[];
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
}

// Réglage numérique : presets cliquables + valeur personnalisée libre.
function NumberSetting({ label, presets, min, max, value, onChange }: NumberSettingProps) {
  const inputId = useId();
  const [draft, setDraft] = useState(String(value));
  const isPreset = presets.includes(value);

  useEffect(() => setDraft(String(value)), [value]);

  function commitDraft() {
    const next = parseSettingValue(draft, min, max);
    if (next === null) {
      setDraft(String(value));
      return;
    }
    setDraft(String(next));
    if (next !== value) onChange(next);
  }

  return (
    <div className="setting-row number-setting">
      <span>{label}</span>
      <div className="number-setting-controls">
        <div className="segmented" role="group" aria-label={`${label} — préréglages`}>
          {presets.map((n) => (
            <button
              type="button"
              key={n}
              className={value === n ? 'active' : ''}
              onClick={() => {
                setDraft(String(n));
                onChange(n);
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <label className="custom-number" htmlFor={inputId}>
          <span>Valeur libre ({min}–{max})</span>
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            step={1}
            min={min}
            max={max}
            className={isPreset ? 'num-input' : 'num-input custom active'}
            value={draft}
            aria-label={`${label} — valeur personnalisée`}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
        </label>
      </div>
    </div>
  );
}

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
        const wordAudio = audioUrl(pack, l.audio?.file ?? null);
        if (wordAudio) urls.add(wordAudio);
        for (const ex of l.examples) {
          const exampleAudio = audioUrl(pack, ex.audio);
          if (exampleAudio) urls.add(exampleAudio);
        }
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
      <NumberSetting
        label="Nouvelles cartes par jour"
        presets={[5, 10, 15, 20]}
        min={1}
        max={200}
        value={settings.newPerDay}
        onChange={(v) => void updateSettings({ newPerDay: v })}
      />
      <NumberSetting
        label="Carte ratée revient après (min)"
        presets={[1, 5, 10, 30]}
        min={1}
        max={120}
        value={settings.againDelayMin}
        onChange={(v) => void updateSettings({ againDelayMin: v })}
      />
      <NumberSetting
        label="Durée max de session (min)"
        presets={[5, 10, 15, 30]}
        min={1}
        max={240}
        value={settings.maxMinutes}
        onChange={(v) => void updateSettings({ maxMinutes: v })}
      />
      <div className="setting-row">
        <span>Question suivante auto (quiz), en secondes (0 = manuel)</span>
        <input
          type="number"
          min={0}
          max={30}
          className="num-input"
          value={settings.quizNextDelaySec}
          onChange={(e) => {
            const v = Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0)));
            void updateSettings({ quizNextDelaySec: v });
          }}
        />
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
        <button onClick={() => void exportJson()}>Exporter (JSON)</button>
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
