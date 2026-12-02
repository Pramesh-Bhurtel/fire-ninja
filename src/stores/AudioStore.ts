import { create } from 'zustand';
import { AudioManager } from '../audio/AudioManager';

interface PoolStat {
  size: number;
  nextIndex: number;
}

interface AudioState {
  audioContextState: 'suspended' | 'running';
  isMuted: boolean;
  poolStats: Record<string, PoolStat>;
  // Actions
  setAudioContextState: (state: 'suspended' | 'running') => void;
  setMuted: (muted: boolean) => void;
  updatePoolStat: (soundName: string, stat: PoolStat) => void;
}

export const useAudioStore = create<AudioState>((set) => ({
  audioContextState: 'suspended',
  isMuted: false,
  poolStats: {},
  setAudioContextState: (state) => set({ audioContextState: state }),
  setMuted: (muted) => {
    set({ isMuted: muted });
    AudioManager.setMasterVolume(muted ? 0 : 1);
  },
  updatePoolStat: (soundName, stat) =>
    set((s) => ({ poolStats: { ...s.poolStats, [soundName]: stat } })),
}));
