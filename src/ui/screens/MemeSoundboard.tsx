import type React from 'react';
import { useEffect, useState } from 'react';
import { AudioManager } from '../../audio/AudioManager';

interface MemeSoundEntry {
  id: string;
  label: string;
  filename: string;
  color: string;
}

// Map filename to already-loaded AudioManager key
const FILE_TO_KEY: Record<string, string> = {
  'boom.mp3': 'boom',
  'boomx.mp3': 'boomx',
  'click.mp3': 'click',
  'click2.mp3': 'click2',
  'click3.mp3': 'click3',
};

export function MemeSoundboard({ onClose }: { onClose?: () => void }) {
  const [tracks, setTracks] = useState<MemeSoundEntry[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}assets/audio/meme-tracks.json`)
      .then((r) => r.json())
      .then((data: MemeSoundEntry[]) => setTracks(data))
      .catch(() => console.warn('[MemeSoundboard] Failed to load meme-tracks.json'));
  }, []);

  function handlePlay(entry: MemeSoundEntry) {
    const soundKey = FILE_TO_KEY[entry.filename] ?? entry.id;
    if (entry.id === 'double-boom') {
      AudioManager.playSound('boom', 1.0, 1.0);
      setTimeout(() => AudioManager.playSound('boom', 1.2, 0.9), 200);
    } else {
      AudioManager.playSound(soundKey, 1.0, 1.0);
    }
    setPlaying(entry.id);
    setTimeout(() => setPlaying(null), 600);
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'var(--color-surface)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
        padding: 'var(--space-4)',
        zIndex: 'var(--z-modal)' as React.CSSProperties['zIndex'],
        maxHeight: '50vh',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-3)',
        }}
      >
        <h2 style={{ color: 'var(--color-primary)', margin: 0, fontSize: 'var(--font-size-lg)' }}>
          🎵 Meme Soundboard
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-muted)',
              fontSize: 'var(--font-size-lg)',
              cursor: 'pointer',
              padding: 'var(--space-1)',
              lineHeight: 1,
            }}
            aria-label="Close soundboard"
          >
            ✕
          </button>
        )}
      </div>

      {tracks.length === 0 ? (
        <p
          style={{
            color: 'var(--color-text-muted)',
            fontSize: 'var(--font-size-sm)',
            textAlign: 'center',
          }}
        >
          No sound tracks found.
        </p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 'var(--space-2)',
          }}
        >
          {tracks.map((track) => (
            <button
              key={track.id}
              onClick={() => handlePlay(track)}
              style={{
                background: playing === track.id ? track.color : 'rgba(255,255,255,0.05)',
                border: `2px solid ${track.color}`,
                borderRadius: 'var(--radius-sm)',
                color: playing === track.id ? '#000' : track.color,
                padding: 'var(--space-3) var(--space-2)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                transition: 'all var(--transition-fast)',
              }}
            >
              {track.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
