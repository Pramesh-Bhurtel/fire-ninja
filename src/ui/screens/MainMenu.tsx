import type React from 'react';

interface MainMenuProps {
  onPlay: () => void;
  onAR: () => void;
  onSettings: () => void;
  onAchievements: () => void;
  onLeaderboard: () => void;
  onSoundboard: () => void;
}

function NavButton({
  label,
  onClick,
  tabIndex,
  dataTestId,
}: {
  label: string;
  onClick: () => void;
  tabIndex: number;
  dataTestId?: string;
}) {
  return (
    <button
      tabIndex={tabIndex}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      className="btn-fire"
      data-testid={dataTestId}
      style={{
        width: '100%',
        maxWidth: '280px',
        padding: 'var(--space-3) var(--space-6)',
        fontSize: 'var(--font-size-lg)',
        marginBottom: 'var(--space-3)',
        textAlign: 'center',
      }}
    >
      {label}
    </button>
  );
}

export function MainMenu({
  onPlay,
  onAR,
  onSettings,
  onAchievements,
  onLeaderboard,
  onSoundboard,
}: MainMenuProps) {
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
      }}
    >
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}>
        <div
          style={{
            fontSize: 'clamp(2.5rem, 8vw, var(--font-size-4xl))',
            fontWeight: 900,
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            lineHeight: 1.1,
            letterSpacing: '-1px',
          }}
        >
          🔥 FIRE NINJA
        </div>
        <div
          style={{
            color: 'var(--color-secondary)',
            fontSize: 'var(--font-size-lg)',
            marginTop: 'var(--space-2)',
            fontStyle: 'italic',
          }}
        >
          Maka Bosada Aag
        </div>
      </div>

      {/* Navigation */}
      <div
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}
      >
        <NavButton label="▶  PLAY" onClick={onPlay} tabIndex={1} dataTestId="play-button" />
        <NavButton label="📷  AR MODE" onClick={onAR} tabIndex={2} />
        <NavButton label="⚙  SETTINGS" onClick={onSettings} tabIndex={3} />
        <NavButton label="🏆  ACHIEVEMENTS" onClick={onAchievements} tabIndex={4} />
        <NavButton label="📊  LEADERBOARD" onClick={onLeaderboard} tabIndex={5} />
        <NavButton label="🎵  SOUNDBOARD" onClick={onSoundboard} tabIndex={6} />
      </div>

      {/* Version */}
      <div
        style={{
          position: 'absolute',
          bottom: 'var(--space-4)',
          right: 'var(--space-4)',
          color: 'var(--color-text-dim)',
          fontSize: 'var(--font-size-xs)',
        }}
      >
        v1.0.0
      </div>
    </div>
  );
}
