import { useCallback, useEffect, useRef, useState } from 'react';

export interface RecordedVoiceNote {
  bytes: Uint8Array;
  mimeType: string;
  durationMs: number;
  waveform: number[];
}

export function useVoiceRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [liveBars, setLiveBars] = useState<number[]>(() => Array<number>(24).fill(0.15));

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const samplesRef = useRef<number[]>([]);
  const startedAtRef = useRef(0);

  const cleanupResources = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    recorderRef.current = null;
    setIsRecording(false);
  }, []);

  useEffect(() => cleanupResources, [cleanupResources]);

  const startRecording = useCallback(async () => {
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('Voice recording is not supported in this browser.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;
    chunksRef.current = [];
    samplesRef.current = [];
    startedAtRef.current = Date.now();
    setElapsedMs(0);

    const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

    const recorder = new MediaRecorder(stream, { mimeType: preferredMime });
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.start(100);
    recorderRef.current = recorder;
    setIsRecording(true);

    const ctx = new AudioContext();
    audioCtxRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    source.connect(analyser);
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    timerRef.current = window.setInterval(() => {
      analyser.getByteFrequencyData(dataArray);
      const peak = dataArray.reduce((max, val) => Math.max(max, val), 0) / 255;
      const level = Math.max(0.1, Math.min(1, peak));
      samplesRef.current.push(level);
      setElapsedMs(Date.now() - startedAtRef.current);
      setLiveBars((prev) => [...prev.slice(1), level]);
    }, 80);
  }, []);

  const stopRecording = useCallback((): Promise<RecordedVoiceNote> => {
    return new Promise((resolve, reject) => {
      const recorder = recorderRef.current;
      if (!recorder) {
        cleanupResources();
        reject(new Error('No active recording.'));
        return;
      }

      const durationMs = Math.max(300, Date.now() - startedAtRef.current);
      const samples = samplesRef.current;
      const bars: number[] = [];
      const bucketCount = 28;
      for (let i = 0; i < bucketCount; i += 1) {
        const idx = Math.floor((i / bucketCount) * Math.max(1, samples.length));
        bars.push(Number((samples[idx] ?? 0.25).toFixed(2)));
      }

      recorder.onstop = () => {
        const mimeType = recorder.mimeType.split(';')[0] || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        void blob
          .arrayBuffer()
          .then((buf) => {
            cleanupResources();
            resolve({ bytes: new Uint8Array(buf), mimeType, durationMs, waveform: bars });
          })
          .catch((err: unknown) => {
            cleanupResources();
            reject(err instanceof Error ? err : new Error('Failed to read recording.'));
          });
      };

      recorder.stop();
    });
  }, [cleanupResources]);

  const cancelRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    cleanupResources();
  }, [cleanupResources]);

  return { isRecording, elapsedMs, liveBars, startRecording, stopRecording, cancelRecording };
}
