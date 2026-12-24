import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function formatAudioMs(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins)}:${String(secs).padStart(2, '0')}`;
}

export function VoiceNotePlayer({
  blobUrl,
  durationMs,
  waveform,
  isOwn,
}: {
  blobUrl: string;
  durationMs: number;
  waveform: number[];
  isOwn: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const bars = waveform.length > 0 ? waveform : Array<number>(24).fill(0.35);

  useEffect(() => {
    const audio = new Audio(blobUrl);
    audioRef.current = audio;

    const handleTime = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setProgress(Math.min(1, audio.currentTime / audio.duration));
      }
    };
    const handleEnded = () => {
      setPlaying(false);
      setProgress(0);
    };

    audio.addEventListener('timeupdate', handleTime);
    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTime);
      audio.removeEventListener('ended', handleEnded);
      audioRef.current = null;
    };
  }, [blobUrl]);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    void audio
      .play()
      .then(() => {
        setPlaying(true);
      })
      .catch(() => {
        setPlaying(false);
      });
  }

  function seekToRatio(ratio: number) {
    const audio = audioRef.current;
    if (!audio || !audio.duration || !Number.isFinite(audio.duration)) return;
    audio.currentTime = audio.duration * ratio;
    setProgress(ratio);
  }

  return (
    <div className="flex min-w-[210px] items-center gap-2.5 py-0.5">
      <button
        type="button"
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        onClick={togglePlay}
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          isOwn ? 'bg-black/15 hover:bg-black/25' : 'bg-surface text-ink hover:bg-canvas'
        }`}
      >
        {playing ? (
          <Pause className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
        )}
      </button>

      <div className="flex flex-1 flex-col gap-1">
        <div
          className="flex h-7 items-center gap-0.5"
          role="slider"
          aria-label="Voice note progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          tabIndex={0}
        >
          {bars.map((amp, idx) => {
            const filled = idx / bars.length <= progress;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Seek ${String(Math.round((idx / bars.length) * 100))}%`}
                onClick={() => {
                  seekToRatio(idx / bars.length);
                }}
                style={{ height: `${String(Math.max(20, Math.round(amp * 100)))}%` }}
                className={`w-1 flex-1 rounded-full transition-opacity ${
                  filled ? 'opacity-100' : 'opacity-40'
                } bg-current`}
              />
            );
          })}
        </div>
        <span className="font-mono text-[11px] leading-[14px] opacity-80 tabular-nums">
          {formatAudioMs(durationMs)}
        </span>
      </div>
    </div>
  );
}
