import { create } from 'zustand';

interface PoolStat {
  size: number;
  nextIndex: number;
}

interface AudioState {
  audioContextState: 'suspended' | 'running';
  poolStats: Record<string, PoolStat>;
  // Actions
  setAudioContextState: (state: 'suspended' | 'running') => void;
  updatePoolStat: (soundName: string, stat: PoolStat) => void;
}

export const useAudioStore = create<AudioState>((set) => ({
  audioContextState: 'suspended',
  poolStats: {},
  setAudioContextState: (state) => set({ audioContextState: state }),
  updatePoolStat: (soundName, stat) =>
    set((s) => ({ poolStats: { ...s.poolStats, [soundName]: stat } })),
}));
