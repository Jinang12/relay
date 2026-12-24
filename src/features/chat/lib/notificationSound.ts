import { create } from 'zustand';

const SOUND_STORAGE_KEY = 'relay-sound-enabled';

function loadInitialSound(): boolean {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

interface SoundState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  toggle: () => void;
}

export const useSoundStore = create<SoundState>((set, get) => ({
  enabled: loadInitialSound(),
  setEnabled: (enabled) => {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      void 0;
    }
    set({ enabled });
  },
  toggle: () => {
    get().setEnabled(!get().enabled);
  },
}));

export function playNotificationChime(): void {
  if (!useSoundStore.getState().enabled) return;
  if (typeof window === 'undefined' || !('AudioContext' in window)) return;
  try {
    const ctx = new window.AudioContext();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.08);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.25);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    void 0;
  }
}
