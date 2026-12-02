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
    // "double-boom" plays boom twice with a slight delay and pitch shift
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
        background: 'rgba(12, 12, 12, 0.95)',
        border: '1px solid #ff4500',
        borderRadius: '12px 12px 0 0',
        padding: '16px',
        zIndex: 1000,
        maxHeight: '50vh',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
        }}
      >
        <h2 style={{ color: '#ff4500', margin: 0, fontSize: '18px' }}>🎵 Meme Soundboard</h2>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#aaa',
              fontSize: '20px',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        )}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '8px',
        }}
      >
        {tracks.map((track) => (
          <button
            key={track.id}
            onClick={() => handlePlay(track)}
            style={{
              background: playing === track.id ? track.color : 'rgba(255,255,255,0.05)',
              border: `2px solid ${track.color}`,
              borderRadius: '8px',
              color: playing === track.id ? '#000' : track.color,
              padding: '12px 8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 'bold',
              transition: 'all 0.15s ease',
            }}
          >
            {track.label}
          </button>
        ))}
      </div>
    </div>
  );
}
