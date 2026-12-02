import { SaveManager } from '../../systems/SaveManager';

// Achievement definitions (mirrors AchievementSystem — will be consolidated in Task 33)
const ACHIEVEMENTS = [
  { id: 'first-blood', name: 'First Strike', desc: 'Score your first hit', icon: '🩸' },
  { id: 'combo-5', name: 'On Fire', desc: 'Reach combo ×5', icon: '🔥' },
  { id: 'combo-15', name: 'FIRE ULTIMATE', desc: 'Trigger auto-nova', icon: '💥' },
  { id: 'rank-ember', name: 'Ember', desc: 'Reach Ember rank', icon: '🌟' },
  { id: 'rank-blaze', name: 'Blaze', desc: 'Reach Blaze rank', icon: '⭐' },
  { id: 'rank-inferno', name: 'Inferno', desc: 'Reach Inferno rank', icon: '🌠' },
  { id: 'rank-maka', name: 'Fire Master', desc: 'Reach Maka Bosada Aag', icon: '👑' },
  { id: 'level-10', name: 'Apprentice', desc: 'Reach level 10', icon: '🎯' },
  { id: 'level-20', name: 'Master Ninja', desc: 'Reach level 20', icon: '🥷' },
  { id: 'high-score-10k', name: 'Scorcher', desc: 'Score ≥ 10,000', icon: '🏆' },
  { id: 'nova-10', name: 'Novamaster', desc: 'Activate Fire Nova 10× in one run', icon: '🌪️' },
  { id: 'no-bomb-500', name: 'Ghost', desc: 'Reach 500 without hitting a bomb', icon: '👻' },
];

export function Achievements({ onBack }: { onBack: () => void }) {
  const save = SaveManager.getCurrent();
  const achievements = save.achievements;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--color-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 'var(--z-overlay)',
        padding: 'var(--space-8)',
        overflowY: 'auto',
      }}
    >
      <h1 style={{ color: 'var(--color-primary)', marginBottom: 'var(--space-8)' }}>
        🏆 Achievements
      </h1>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: 'var(--space-4)',
          width: '100%',
          maxWidth: '800px',
        }}
      >
        {ACHIEVEMENTS.map((a) => {
          const done = achievements[a.id] === true;
          return (
            <div
              key={a.id}
              className="glass-panel"
              style={{
                padding: 'var(--space-4)',
                textAlign: 'center',
                filter: done ? 'none' : 'grayscale(1) brightness(0.5)',
                position: 'relative',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: 'var(--space-2)' }}>{a.icon}</div>
              {!done && (
                <div
                  style={{ position: 'absolute', top: 8, right: 8, fontSize: '12px', opacity: 0.6 }}
                >
                  🔒
                </div>
              )}
              <div
                style={{
                  color: done ? 'var(--color-text)' : 'var(--color-text-dim)',
                  fontWeight: 700,
                  fontSize: 'var(--font-size-sm)',
                }}
              >
                {a.name}
              </div>
              <div
                style={{
                  color: 'var(--color-text-muted)',
                  fontSize: 'var(--font-size-xs)',
                  marginTop: 'var(--space-1)',
                }}
              >
                {done ? a.desc : '???'}
              </div>
            </div>
          );
        })}
      </div>
      <button className="btn-fire" onClick={onBack} style={{ marginTop: 'var(--space-8)' }}>
        ← Back
      </button>
    </div>
  );
}
