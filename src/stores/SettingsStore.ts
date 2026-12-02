import { create } from 'zustand';
import { AudioManager } from '../audio/AudioManager';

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
  setMasterVolume: (v) => {
    const clamped = Math.max(0, Math.min(1, v));
    set({ masterVolume: clamped });
    AudioManager.setMasterVolume(clamped);
  },
  setSFXVolume: (v) => {
    const clamped = Math.max(0, Math.min(1, v));
    set({ sfxVolume: clamped });
    AudioManager.setSFXVolume(clamped);
  },
  setMusicVolume: (v) => {
    const clamped = Math.max(0, Math.min(1, v));
    set({ musicVolume: clamped });
    AudioManager.setMusicVolume(clamped);
  },
  setActiveCosmetics: (cosmetics) => set({ activeCosmetics: cosmetics }),
}));
