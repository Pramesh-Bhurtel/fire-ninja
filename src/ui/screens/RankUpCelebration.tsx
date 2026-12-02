import type React from 'react';
import { useEffect } from 'react';

export function RankUpCelebration({
  rankName,
  onDismiss,
}: {
  rankName: string;
  onDismiss: () => void;
}) {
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
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.6)',
        cursor: 'pointer',
      }}
    >
      <style>{`
        @keyframes rankPop {
          0%   { opacity: 0; transform: scale(0.5) rotate(-5deg); }
          60%  { opacity: 1; transform: scale(1.1) rotate(2deg); }
          100% { opacity: 1; transform: scale(1) rotate(0deg); }
        }
      `}</style>
      <div style={{ animation: 'rankPop 0.6s ease forwards', textAlign: 'center' }}>
        <div style={{ fontSize: 'var(--font-size-4xl)', marginBottom: 'var(--space-4)' }}>🔥</div>
        <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-lg)' }}>
          RANK UP!
        </div>
        <div
          style={{
            color: 'var(--color-accent)',
            fontSize: 'var(--font-size-3xl)',
            fontWeight: 900,
            letterSpacing: '-1px',
          }}
        >
          {rankName}
        </div>
      </div>
    </div>
  );
}
