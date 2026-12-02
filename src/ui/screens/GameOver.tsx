import { usePlayerStore, RANK_NAMES } from '../../stores/PlayerStore';

export function GameOver({
  onRestart,
  onMainMenu,
}: {
  onRestart: () => void;
  onMainMenu: () => void;
}) {
  const { sessionScore, highScore, currentRankIndex } = usePlayerStore();

  return (
    <div
      data-testid="game-over-screen"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(12, 12, 12, 0.96)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 'var(--z-modal)',
        gap: 'var(--space-6)',
      }}
    >
      <div
        style={{
          color: 'var(--color-danger)',
          fontSize: 'var(--font-size-3xl)',
          fontWeight: 900,
        }}
      >
        GAME OVER
      </div>
      <div
        className="glass-panel"
        style={{ padding: 'var(--space-8)', textAlign: 'center', minWidth: '240px' }}
      >
        <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
          SCORE
        </div>
        <div
          data-testid="session-score"
          style={{
            color: 'var(--color-primary)',
            fontSize: 'var(--font-size-3xl)',
            fontWeight: 700,
          }}
        >
          {sessionScore.toLocaleString()}
        </div>
        <div
          style={{
            color: 'var(--color-text-muted)',
            fontSize: 'var(--font-size-sm)',
            marginTop: 'var(--space-4)',
          }}
        >
          BEST
        </div>
        <div
          style={{
            color: 'var(--color-accent)',
            fontSize: 'var(--font-size-xl)',
            fontWeight: 700,
          }}
        >
          {highScore.toLocaleString()}
        </div>
        <div
          style={{
            color: 'var(--color-secondary)',
            marginTop: 'var(--space-4)',
            fontSize: 'var(--font-size-sm)',
          }}
        >
          Rank: <strong>{RANK_NAMES[currentRankIndex]}</strong>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
        <button className="btn-fire" onClick={onRestart}>
          🔄 Restart
        </button>
        <button
          onClick={onMainMenu}
          style={{
            background: 'transparent',
            border: '1px solid var(--color-border-active)',
            color: 'var(--color-text)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-3) var(--space-6)',
            cursor: 'pointer',
            fontSize: 'var(--font-size-base)',
          }}
        >
          🏠 Menu
        </button>
      </div>
    </div>
  );
}
