import { useEffect, useRef, useState } from 'react';

interface Props {
  url: string;
  label?: string;
  autoPlay?: boolean;
}

// Lecteur audio LOD : lecture, répétition, ralenti (playbackRate).
export default function AudioButton({ url, label, autoPlay }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [slow, setSlow] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Lecture automatique au chargement (exercice audio : pas de clic parasite).
  useEffect(() => {
    if (autoPlay) play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, autoPlay]);

  function ensure(): HTMLAudioElement {
    if (!audioRef.current) {
      audioRef.current = new Audio(url);
      audioRef.current.preload = 'auto';
      audioRef.current.onended = () => setPlaying(false);
    }
    return audioRef.current;
  }

  function play() {
    const a = ensure();
    a.playbackRate = slow ? 0.75 : 1;
    void a.play().then(() => setPlaying(true)).catch(() => undefined);
  }

  function toggleSlow() {
    setSlow((s) => {
      const next = !s;
      if (audioRef.current) audioRef.current.playbackRate = next ? 0.75 : 1;
      return next;
    });
  }

  return (
    <span className="audio-controls">
      <button className="audio-btn" onClick={play} aria-label={label ?? 'Écouter'}>
        {playing ? '▶…' : '▶ Écouter'}
      </button>
      <button className="audio-btn small" onClick={play} aria-label="Répéter">
        🔁
      </button>
      <button
        className={slow ? 'audio-btn small active' : 'audio-btn small'}
        onClick={toggleSlow}
        aria-label="Ralenti"
        aria-pressed={slow}
      >
        🐢
      </button>
    </span>
  );
}
