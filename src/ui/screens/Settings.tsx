import type React from 'react';
import { useSettingsStore } from '../../stores/SettingsStore';
import { useAudioStore } from '../../stores/AudioStore';
import { AudioManager } from '../../audio/AudioManager';
import { usePlayerStore } from '../../stores/PlayerStore';
import { SaveManager } from '../../systems/SaveManager';

function VolumeSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <label style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
          {label}
        </label>
        <span style={{ color: 'var(--color-accent)', fontSize: 'var(--font-size-sm)' }}>
          {Math.round(value * 100)}%
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
      />
    </div>
  );
}

export function Settings({ onBack }: { onBack: () => void }) {
  const { masterVolume, sfxVolume, musicVolume, setMasterVolume, setSFXVolume, setMusicVolume } =
    useSettingsStore();
  const audioContextState = useAudioStore((s) => s.audioContextState);
  const { unlockedCosmetics } = usePlayerStore();

  function handleMasterVolume(v: number) {
    setMasterVolume(v);
    AudioManager.setMasterVolume(v);
    const save = SaveManager.getCurrent();
    SaveManager.debouncedSave({ ...save, settings: { ...save.settings, masterVolume: v } });
  }

  function handleSFXVolume(v: number) {
    setSFXVolume(v);
    AudioManager.setSFXVolume(v);
    const save = SaveManager.getCurrent();
    SaveManager.debouncedSave({ ...save, settings: { ...save.settings, sfxVolume: v } });
  }

  function handleMusicVolume(v: number) {
    setMusicVolume(v);
    AudioManager.setMusicVolume(v);
    const save = SaveManager.getCurrent();
    SaveManager.debouncedSave({ ...save, settings: { ...save.settings, musicVolume: v } });
  }

  function handleUnlockAudio() {
    AudioManager.init();
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--color-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 'var(--z-overlay)' as React.CSSProperties['zIndex'],
        padding: 'var(--space-8)',
      }}
    >
      <h1 style={{ color: 'var(--color-primary)', marginBottom: 'var(--space-8)' }}>⚙ Settings</h1>
      <div
        className="glass-panel"
        style={{
          padding: 'var(--space-8)',
          width: '100%',
          maxWidth: '400px',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-6)',
        }}
      >
        {/* Audio context status banner */}
        {audioContextState === 'suspended' && (
          <div
            style={{
              background: 'rgba(255, 69, 0, 0.1)',
              border: '1px solid var(--color-border-active)',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-3)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 'var(--space-3)',
            }}
          >
            <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
              🔇 Audio blocked by browser
            </span>
            <button
              className="btn-fire"
              onClick={handleUnlockAudio}
              style={{ padding: 'var(--space-1) var(--space-3)', fontSize: 'var(--font-size-xs)' }}
            >
              Unlock
            </button>
          </div>
        )}
        {audioContextState === 'running' && (
          <div
            style={{
              color: 'var(--color-success)',
              fontSize: 'var(--font-size-xs)',
              textAlign: 'center',
            }}
          >
            🔊 Audio active
          </div>
        )}

        <VolumeSlider label="🔊 Master Volume" value={masterVolume} onChange={handleMasterVolume} />
        <VolumeSlider label="🎮 SFX Volume" value={sfxVolume} onChange={handleSFXVolume} />
        <VolumeSlider label="🎵 Music Volume" value={musicVolume} onChange={handleMusicVolume} />

        {unlockedCosmetics.length > 0 && (
          <div>
            <div
              style={{
                color: 'var(--color-text-muted)',
                fontSize: 'var(--font-size-sm)',
                marginBottom: 'var(--space-2)',
              }}
            >
              Cosmetics
            </div>
            <div style={{ color: 'var(--color-text)', fontSize: 'var(--font-size-sm)' }}>
              {unlockedCosmetics.join(', ')}
            </div>
          </div>
        )}
      </div>
      <button className="btn-fire" onClick={onBack} style={{ marginTop: 'var(--space-8)' }}>
        ← Back
      </button>
    </div>
  );
}
