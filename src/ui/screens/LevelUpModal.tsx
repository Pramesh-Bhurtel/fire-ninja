import type React from 'react';
import { useEffect } from 'react';

export function LevelUpModal({ level, onDismiss }: { level: number; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 2000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      onClick={onDismiss}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--z-modal)' as React.CSSProperties['zIndex'],
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.3)',
        cursor: 'pointer',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
      `}</style>
      <div className="glass-panel" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
        <div
          style={{
            color: 'var(--color-success)',
            fontSize: 'var(--font-size-3xl)',
            fontWeight: 900,
          }}
        >
          LEVEL UP!
        </div>
        <div
          style={{
            color: 'var(--color-accent)',
            fontSize: 'var(--font-size-2xl)',
            marginTop: 'var(--space-2)',
          }}
        >
          Level {level}
        </div>
        <div
          style={{
            color: 'var(--color-text-muted)',
            fontSize: 'var(--font-size-sm)',
            marginTop: 'var(--space-4)',
          }}
        >
          Tap to dismiss
        </div>
      </div>
    </div>
  );
}
