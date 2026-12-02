// Thin wrapper providing a stable reference to AudioManager for React components.
import { useCallback } from 'react';
import { AudioManager } from '../audio/AudioManager';

export function useAudioManager() {
  const playSound = useCallback(
    (name: string, pitch = 1.0, volume = 1.0, position?: { x: number; y: number }) =>
      AudioManager.playSound(name, pitch, volume, position),
    []
  );
  const setMasterVolume = useCallback((v: number) => AudioManager.setMasterVolume(v), []);
  const setSFXVolume = useCallback((v: number) => AudioManager.setSFXVolume(v), []);
  const setMusicVolume = useCallback((v: number) => AudioManager.setMusicVolume(v), []);
  return { playSound, setMasterVolume, setSFXVolume, setMusicVolume };
}
