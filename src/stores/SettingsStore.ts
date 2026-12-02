import { create } from 'zustand';

interface SettingsState {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  activeCosmetics: string[];
  // Actions
  setMasterVolume: (v: number) => void;
  setSFXVolume: (v: number) => void;
  setMusicVolume: (v: number) => void;
  setActiveCosmetics: (cosmetics: string[]) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  masterVolume: 1.0,
  sfxVolume: 1.0,
  musicVolume: 0.8,
  activeCosmetics: [],
  setMasterVolume: (v) => set({ masterVolume: Math.max(0, Math.min(1, v)) }),
  setSFXVolume: (v) => set({ sfxVolume: Math.max(0, Math.min(1, v)) }),
  setMusicVolume: (v) => set({ musicVolume: Math.max(0, Math.min(1, v)) }),
  setActiveCosmetics: (cosmetics) => set({ activeCosmetics: cosmetics }),
}));
