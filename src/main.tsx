import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { SaveManager } from './systems/SaveManager';
import { useSettingsStore } from './stores/SettingsStore';
import { usePlayerStore } from './stores/PlayerStore';
import { AudioManager } from './audio/AudioManager';

async function init() {
  // Run legacy data migration first (safe no-op if no legacy data exists)
  await SaveManager.migrate_from_localStorage().catch((err) =>
    console.error('Migration failed:', err)
  );

  // Load persisted save data from IndexedDB and sync to Zustand stores
  const save = await SaveManager.load().catch((err) => {
    console.error('Save load failed:', err);
    return null;
  });

  if (save) {
    // Sync settings into SettingsStore
    useSettingsStore.getState().setMasterVolume(save.settings.masterVolume);
    useSettingsStore.getState().setSFXVolume(save.settings.sfxVolume);
    useSettingsStore.getState().setMusicVolume(save.settings.musicVolume);

    // Sync audio volumes
    AudioManager.setMasterVolume(save.settings.masterVolume);
    AudioManager.setSFXVolume(save.settings.sfxVolume);
    AudioManager.setMusicVolume(save.settings.musicVolume);

    // Sync player high score
    usePlayerStore.getState().setHighScore(save.highScore);
  }

  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('Root element not found');

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

init().catch((err) => console.error('App init failed:', err));
