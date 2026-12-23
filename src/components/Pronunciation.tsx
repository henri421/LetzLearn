import { useEffect, useRef, useState } from 'react';
import type { Pack, Lexeme } from '../schema/pack';
import { audioUrl, loadPack } from '../engine/packLoader';
import AudioButton from './AudioButton';
import { asrAvailable, transcribe } from '../engine/asr';
import { scorePronunciation, type PronunciationVerdict } from '../engine/pronunciationScore';
import { db } from '../db/database';

interface Props {
  lang: string;
  onExit: () => void;
}

const NB = 6;

// Exercice de prononciation : modèle LOD -> enregistrement micro (mémoire uniquement,
// jamais stocké) -> réécoute -> auto-évaluation.
export default function Pronunciation({ lang, onExit }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [words, setWords] = useState<Lexeme[]>([]);
  const [index, setIndex] = useState(0);
  const [recording, setRecording] = useState<Blob | null>(null);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [done, setDone] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verdict, setVerdict] = useState<PronunciationVerdict | null>(null);
  const [transcript, setTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    void (async () => {
      const p = await loadPack(lang);
      setPack(p);
      const withAudio = p.lexemes.filter((l) => l.audio?.file && l.audio.kind === 'native');
      const picked: Lexeme[] = [];
      const used = new Set<string>();
      while (picked.length < NB && withAudio.length > 0) {
        const l = withAudio[Math.floor(Math.random() * withAudio.length)];
        if (used.has(l.id)) continue;
        used.add(l.id);
        picked.push(l);
      }
      setWords(picked);
    })();
  }, [lang]);

  async function startRecording() {
    setError(null);
    setRecording(null);
    setVerdict(null);
    setTranscript('');
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    setRecordingUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setRecording(blob);
        setRecordingUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        // Vérification automatique directe après l'enregistrement.
        void verify(blob);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setError('Micro inaccessible — autorise le micro dans le navigateur.');
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }

  async function verify(blob: Blob) {
    if (!pack || !asrAvailable()) return;
    setVerifying(true);
    setVerdict(null);
    setTranscript('');
    try {
      const text = await transcribe(blob);
      setTranscript(text);
      const w = words[index];
      setVerdict(scorePronunciation(text, w.lemma, pack.normalization));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reconnaissance indisponible (hors ligne ?).');
    } finally {
      setVerifying(false);
    }
  }


  if (!pack || words.length === 0) return <p>Chargement…</p>;
  if (index >= words.length) {
    return (
      <section className="panel">
        <h2>Prononciation terminée</h2>
        <p>{done} / {words.length} prononcés « bien » (auto-évaluation)</p>
        <button className="primary" onClick={onExit}>Retour</button>
      </section>
    );
  }

  async function next() {
    const w = words[index];
    if (w && verdict) {
      await db.practiceLogs.add({
        at: Date.now(),
        lang,
        lexemeId: w.id,
        exerciseType: 'pronunciation',
        success: verdict !== 'miss',
        elapsedMs: 0,
      });
      if (verdict === 'exact') setDone((d) => d + 1);
    }
    setRecording(null);
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    setRecordingUrl(null);
    setVerdict(null);
    setTranscript('');
    setIndex(index + 1);
  }

  const w = words[index];
  const modelAudioUrl = audioUrl(pack, w.audio?.file ?? null) ?? '';

  return (
    <section className="panel">
      <p className="progress-line">Mot {index + 1} / {words.length}</p>
      <h2 className="gloss">
        {w.lemma}
        <span className="level-badge">{w.cefr}</span>
      </h2>
      <p className="info">{w.senses[0].gloss_fr}</p>
      {w.ipa && <p className="ipa">[{w.ipa}]</p>}

      <div className="audio-controls">
        <AudioButton url={modelAudioUrl} label={`Écouter ${w.lemma}`} autoPlay />
      </div>

      <div className="io-row" style={{ marginTop: '1rem' }}>
        {isRecording ? (
          <button onClick={stopRecording}>■ Arrêter</button>
        ) : (
          <button onClick={() => void startRecording()}>● Enregistrer ma voix</button>
        )}
        {recordingUrl && (
          <AudioButton
            compact
            url={recordingUrl}
            label="Réécouter mon enregistrement"
            playText="▶ Réécouter"
          />
        )}
      </div>
      {error && <p className="error">{error}</p>}
      {recording && <p className="info">Enregistrement en mémoire uniquement, jamais stocké.</p>}

      {verifying && <p className="info">Reconnaissance vocale en cours…</p>}
      {verdict && (
        <div className={verdict === 'miss' ? 'feedback ko' : 'feedback ok'}>
          <p>
            {verdict === 'exact' && '✓ Parfait !'}
            {verdict === 'close' && '≈ Presque — écoute le modèle et réessaie.'}
            {verdict === 'miss' && '✗ Pas reconnu — réécoute le modèle.'}
          </p>
          {transcript && <p className="info">Transcription : « {transcript} »</p>}
        </div>
      )}

      {verdict && !verifying && (
        <button className="primary" onClick={() => void next()}>
          Suivant
        </button>
      )}

      <button className="link" onClick={onExit}>Quitter</button>
    </section>
  );
}
