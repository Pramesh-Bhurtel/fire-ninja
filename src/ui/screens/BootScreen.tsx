import type React from 'react';
import { useEffect, useState } from 'react';

export function BootScreen() {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const id = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '' : d + '.'));
    }, 400);
    return () => clearInterval(id);
  }, []);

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
        zIndex: 'var(--z-modal)' as React.CSSProperties['zIndex'],
        userSelect: 'none',
      }}
    >
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}>
        <div
          style={{
            fontSize: 'var(--font-size-4xl)',
            fontWeight: 900,
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            lineHeight: 1.1,
            letterSpacing: '-2px',
          }}
        >
          🔥 FIRE NINJA
        </div>
        <div
          style={{
            color: 'var(--color-secondary)',
            fontSize: 'var(--font-size-lg)',
            marginTop: 'var(--space-2)',
          }}
        >
          Maka Bosada Aag
        </div>
      </div>

      {/* Animated loading indicator */}
      <div
        style={{
          color: 'var(--color-text-muted)',
          fontSize: 'var(--font-size-sm)',
          marginTop: 'var(--space-3)',
        }}
      >
        Loading{dots}
      </div>
    </div>
  );
}
