import { useEffect, useState } from 'react';

interface BootScreenProps {
  progress?: number; // 0.0 to 1.0
}

export function BootScreen({ progress = 0 }: BootScreenProps) {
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
        zIndex: 'var(--z-modal)',
        userSelect: 'none',
      }}
    >
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: '48px' }}>
        <div
          style={{
            fontSize: 'var(--font-size-4xl)',
            fontWeight: 900,
            background: 'linear-gradient(135deg, #ff4500, #ffcc00)',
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
            marginTop: '8px',
          }}
        >
          Maka Bosada Aag
        </div>
      </div>

      {/* Progress bar */}
      <div
        style={{
          width: '80%',
          maxWidth: '400px',
          height: '6px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: 'var(--radius-full)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${Math.round(progress * 100)}%`,
            height: '100%',
            background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
            borderRadius: 'var(--radius-full)',
            transition: 'width 0.1s linear',
          }}
        />
      </div>

      <div
        style={{
          color: 'var(--color-text-muted)',
          fontSize: 'var(--font-size-sm)',
          marginTop: '12px',
        }}
      >
        Loading{dots}
      </div>
    </div>
  );
}
