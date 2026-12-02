import type React from 'react';
import { useGameStore } from '../../stores/GameStore';
import { usePlayerStore, RANK_NAMES } from '../../stores/PlayerStore';
import { useARStore } from '../../stores/ARStore';

export function ARModeHUD({ onExit }: { onExit: () => void }) {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const { combo, power, sessionScore, currentRankIndex } = usePlayerStore();
  const { trackerReady, inferenceRate, arMode } = useARStore();

  // Only render during active gameplay (not while the setup overlay is showing)
  if (gamePhase !== 'playing') return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 'var(--z-hud)' as React.CSSProperties['zIndex'],
      }}
    >
      {/* Top status bar */}
      <div
        style={{
          position: 'absolute',
          top: 'var(--space-4)',
          left: 'var(--space-4)',
          right: 'var(--space-4)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}
      >
        {/* Left: power and score */}
        <div
          style={{
            background: 'rgba(0,0,0,0.6)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-2) var(--space-3)',
          }}
        >
          <div style={{ color: 'var(--color-accent)', fontWeight: 700 }}>
            ⚡ {power.toLocaleString()}
          </div>
          <div style={{ color: 'var(--color-primary)', fontWeight: 700 }}>
            🔥 {sessionScore.toLocaleString()}
          </div>
        </div>

        {/* Center: combo */}
        {combo > 1 && (
          <div
            style={{
              background: 'rgba(0,0,0,0.6)',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-2) var(--space-3)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                color: 'var(--color-primary)',
                fontSize: 'var(--font-size-2xl)',
                fontWeight: 900,
              }}
            >
              ×{combo}
            </div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
              COMBO
            </div>
          </div>
        )}

        {/* Right: hand-tracking status and rank */}
        <div
          style={{
            background: 'rgba(0,0,0,0.6)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-2) var(--space-3)',
            textAlign: 'right',
          }}
        >
          <div
            style={{
              color:
                arMode === 'active' && trackerReady
                  ? 'var(--color-success)'
                  : 'var(--color-accent)',
              fontSize: 'var(--font-size-xs)',
            }}
          >
            {arMode === 'active' && trackerReady
              ? `✋ ${inferenceRate} FPS`
              : arMode === 'active'
                ? '✋ Starting…'
                : '✋ Detecting…'}
          </div>
          <div style={{ color: 'var(--color-secondary)', fontSize: 'var(--font-size-xs)' }}>
            {RANK_NAMES[currentRankIndex]}
          </div>
        </div>
      </div>

      {/* Exit button — React owns navigation; the canvas has no interactive
          buttons in AR mode. Needs pointer events, so it sits outside the
          pointer-events-none HUD chrome. */}
      <button
        className="btn-fire"
        onClick={onExit}
        style={{
          position: 'absolute',
          bottom: 'var(--space-4)',
          left: '50%',
          transform: 'translateX(-50%)',
          pointerEvents: 'auto',
          background: 'rgba(255,255,255,0.08)',
          fontSize: 'var(--font-size-sm)',
          padding: 'var(--space-2) var(--space-4)',
        }}
      >
        ← Back to Menu
      </button>
    </div>
  );
}
