import { useEffect, useRef, useState } from 'react';

interface Props {
  url: string;
  label?: string;
  autoPlay?: boolean;
  compact?: boolean;
  playText?: string;
}

// Lecteur audio LOD : lecture, répétition, ralenti (playbackRate).
export default function AudioButton({ url, label, autoPlay, compact, playText }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playRequest = useRef(0);
  const [slow, setSlow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    playRequest.current += 1;
    setPlaying(false);
    setError(null);
    audio.load();
    if (autoPlay) void play();
    return () => {
      playRequest.current += 1;
      audio.pause();
    };
  }, [url, autoPlay]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = slow ? 0.75 : 1;
  }, [slow]);

  async function play() {
    const audio = audioRef.current;
    if (!audio) return;
    const request = ++playRequest.current;
    try {
      audio.playbackRate = slow ? 0.75 : 1;
      await audio.play();
      if (request !== playRequest.current) return;
      setPlaying(true);
      setError(null);
    } catch (cause) {
      if (request !== playRequest.current) return;
      setPlaying(false);
      const name = (cause as { name?: string })?.name;
      setError(name === 'NotAllowedError' ? 'Appuie sur Écouter pour lancer le son.' : 'Audio indisponible.');
    }
  }

  function repeat() {
    const audio = audioRef.current;
    if (audio && audio.readyState > 0) audio.currentTime = 0;
    void play();
  }

  const audioElement = (
    <audio
      key={url}
      ref={audioRef}
      src={url}
      preload="auto"
      onEnded={() => setPlaying(false)}
      onPause={() => setPlaying(false)}
      onError={() => {
        setPlaying(false);
        setError('Audio indisponible.');
      }}
    />
  );

  if (compact) {
    return (
      <span className="audio-compact">
        {audioElement}
        <button
          type="button"
          className={playText ? 'audio-btn' : 'mini-audio'}
          onClick={() => void play()}
          aria-label={label ?? 'Écouter'}
        >
          {playing ? '▶…' : playText ?? '▶'}
        </button>
        {error && <span className="audio-error" role="alert">{error}</span>}
      </span>
    );
  }

  return (
    <span className="audio-controls">
      {audioElement}
      <button type="button" className="audio-btn" onClick={() => void play()} aria-label={label ?? 'Écouter'}>
        {playing ? '▶…' : playText ?? '▶ Écouter'}
      </button>
      <button type="button" className="audio-btn small" onClick={repeat} aria-label="Répéter">
        🔁
      </button>
      <button
        type="button"
        className={slow ? 'audio-btn small active' : 'audio-btn small'}
        onClick={() => setSlow((value) => !value)}
        aria-label="Ralenti"
        aria-pressed={slow}
      >
        🐢
      </button>
      {error && <span className="audio-error" role="alert">{error}</span>}
    </span>
  );
}
