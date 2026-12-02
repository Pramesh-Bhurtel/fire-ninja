interface MainMenuProps {
  onPlay: () => void;
  onAR: () => void;
  onSettings: () => void;
  onAchievements: () => void;
  onLeaderboard: () => void;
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
        padding: '14px 24px',
        fontSize: 'var(--font-size-lg)',
        marginBottom: '12px',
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
        zIndex: 'var(--z-overlay)',
      }}
    >
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: '48px' }}>
        <div
          style={{
            fontSize: 'clamp(2.5rem, 8vw, 5rem)',
            fontWeight: 900,
            background: 'linear-gradient(135deg, #ff4500, #ffcc00)',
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
            marginTop: '8px',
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
      </div>

      {/* Version */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          color: 'var(--color-text-dim)',
          fontSize: 'var(--font-size-xs)',
        }}
      >
        v1.0.0
      </div>
    </div>
  );
}
