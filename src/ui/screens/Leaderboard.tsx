import type React from 'react';
import { SaveManager } from '../../systems/SaveManager';
import { RANK_NAMES } from '../../stores/PlayerStore';

export function Leaderboard({ onBack }: { onBack: () => void }) {
  const save = SaveManager.getCurrent();
  const history = [...save.runHistory].sort((a, b) => b.score - a.score);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--color-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 'var(--z-overlay)' as React.CSSProperties['zIndex'],
        padding: 'var(--space-8)',
        overflowY: 'auto',
      }}
    >
      <h1 style={{ color: 'var(--color-primary)', marginBottom: 'var(--space-8)' }}>
        📊 Leaderboard
      </h1>
      {history.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)' }}>No runs yet. Play to set a score!</div>
      ) : (
        <div style={{ width: '100%', maxWidth: '600px' }}>
          {history.slice(0, 10).map((run, i) => (
            <div
              key={i}
              className="glass-panel"
              style={{
                padding: 'var(--space-4)',
                marginBottom: 'var(--space-3)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <div
                  style={{
                    color: i === 0 ? 'var(--color-accent)' : 'var(--color-text-muted)',
                    fontWeight: 700,
                    fontSize: 'var(--font-size-lg)',
                    minWidth: '28px',
                  }}
                >
                  #{i + 1}
                </div>
                <div>
                  <div
                    style={{
                      color: 'var(--color-primary)',
                      fontSize: 'var(--font-size-xl)',
                      fontWeight: 700,
                    }}
                  >
                    {run.score.toLocaleString()}
                  </div>
                  <div
                    style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}
                  >
                    Lv.{run.levelReached} • {RANK_NAMES[run.rankIndex]}
                  </div>
                </div>
              </div>
              <div style={{ color: 'var(--color-text-dim)', fontSize: 'var(--font-size-xs)' }}>
                {new Date(run.date).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}
      <button className="btn-fire" onClick={onBack} style={{ marginTop: 'var(--space-8)' }}>
        ← Back
      </button>
    </div>
  );
}
