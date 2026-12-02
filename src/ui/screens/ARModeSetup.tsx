import type React from 'react';
import { useState } from 'react';

export function ARModeSetup({
  permission,
  onStart,
  onReturn,
}: {
  permission: 'unknown' | 'granted' | 'denied';
  /** Called when the user clicks the "Start AR" button — triggers getUserMedia on a user gesture. */
  onStart: () => void;
  onReturn: () => void;
}) {
  const [starting, setStarting] = useState(false);

  if (permission === 'granted') return null;

  function handleStart() {
    setStarting(true);
    onStart();
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--z-modal)' as React.CSSProperties['zIndex'],
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(12,12,12,0.95)',
        padding: 'var(--space-8)',
      }}
    >
      {permission === 'denied' ? (
        <>
          <div style={{ fontSize: '3rem', marginBottom: 'var(--space-6)' }}>📷❌</div>
          <h2 style={{ color: 'var(--color-danger)', textAlign: 'center' }}>
            Camera access required for AR mode
          </h2>
          <p
            style={{
              color: 'var(--color-text-muted)',
              textAlign: 'center',
              maxWidth: '400px',
              marginBottom: 'var(--space-6)',
            }}
          >
            Your camera was blocked. Enable camera permissions in your browser settings and reload.
          </p>
          <button className="btn-fire" onClick={onReturn}>
            Return to Standard Mode
          </button>
        </>
      ) : (
        <>
          <div style={{ fontSize: '3rem', marginBottom: 'var(--space-6)' }}>📷</div>
          <h2 style={{ color: 'var(--color-primary)', textAlign: 'center' }}>AR Mode</h2>
          <p
            style={{
              color: 'var(--color-text-muted)',
              textAlign: 'center',
              maxWidth: '400px',
              marginBottom: 'var(--space-6)',
            }}
          >
            Fire Ninja uses your front camera for hand tracking. All processing is local — no video
            is transmitted to any server.
          </p>
          <button
            className="btn-fire"
            onClick={handleStart}
            disabled={starting}
            style={{ marginBottom: 'var(--space-4)' }}
          >
            {starting ? 'Starting…' : '🎮 Start AR Mode'}
          </button>
          <button
            className="btn-fire"
            onClick={onReturn}
            style={{ background: 'rgba(255,255,255,0.08)', fontSize: 'var(--font-size-sm)' }}
          >
            Return to Standard Mode
          </button>
        </>
      )}
    </div>
  );
}
