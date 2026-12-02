import type React from 'react';
import { usePlayerStore, RANK_NAMES } from '../../stores/PlayerStore';
import { useGameStore } from '../../stores/GameStore';

const SKILLS = [
  { key: 'A', label: '🔥 Nova', level: 1 },
  { key: 'S', label: '❄ Freeze', level: 5 },
  { key: 'D', label: '☄ Meteor', level: 10 },
  { key: 'W', label: '⚔ Blade', level: 15 },
] as const;

export function GameHUD() {
  const {
    combo,
    power,
    sessionScore,
    highScore,
    currentRankIndex,
    playerLevel,
    playerXP,
    shieldActive,
    bellowsMultiplier,
  } = usePlayerStore();
  const { gamePhase } = useGameStore();

  const rankName = RANK_NAMES[currentRankIndex];
  const xpNeeded = 100 * Math.pow(1.5, playerLevel - 1);
  const xpProgress = Math.min(1, playerXP / xpNeeded);

  if (gamePhase !== 'playing' && gamePhase !== 'paused') return null;

  return (
    <>
      {/* Keyframes for combo expiry bar */}
      <style>{`
        @keyframes comboExpire {
          from { width: 100%; }
          to   { width: 0%;   }
        }
        @media (max-width: 480px) {
          .hud-rank { display: none !important; }
          .hud-high-score { display: none !important; }
        }
      `}</style>

      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 'var(--z-hud)' as React.CSSProperties['zIndex'],
        }}
      >
        {/* ── Top-left: Power and Score ──────────────────────────────────── */}
        <div
          style={{
            position: 'absolute',
            top: 'var(--space-4)',
            left: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          {/* Power */}
          <div
            className="glass-panel"
            style={{ padding: 'var(--space-2) var(--space-4)', minWidth: '120px' }}
          >
            <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
              ⚡ POWER
            </div>
            <div
              data-testid="hud-power"
              style={{
                color: 'var(--color-accent)',
                fontSize: 'var(--font-size-xl)',
                fontWeight: 700,
              }}
            >
              {power.toLocaleString()}
            </div>
          </div>

          {/* Session score + high score annotation */}
          <div
            className="glass-panel"
            style={{ padding: 'var(--space-2) var(--space-4)', minWidth: '120px' }}
          >
            <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
              🔥 SCORE
            </div>
            <div
              data-testid="hud-score"
              style={{
                color: 'var(--color-primary)',
                fontSize: 'var(--font-size-xl)',
                fontWeight: 700,
              }}
            >
              {sessionScore.toLocaleString()}
            </div>
            {highScore > 0 && (
              <div
                className="hud-high-score"
                style={{ color: 'var(--color-text-dim)', fontSize: 'var(--font-size-xs)' }}
              >
                BEST: {highScore.toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {/* ── Top-right: Rank, Level, XP, Shield ────────────────────────── */}
        <div
          style={{
            position: 'absolute',
            top: 'var(--space-4)',
            right: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
            alignItems: 'flex-end',
          }}
        >
          {/* Rank name — collapses on mobile via CSS */}
          <div
            className="glass-panel hud-rank"
            style={{ padding: 'var(--space-2) var(--space-4)' }}
          >
            <div
              style={{
                color: 'var(--color-secondary)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
              }}
            >
              {rankName}
            </div>
          </div>

          {/* Level + XP progress bar */}
          <div
            className="glass-panel"
            style={{ padding: 'var(--space-2) var(--space-4)', minWidth: '120px' }}
          >
            <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
              LVL {playerLevel}
            </div>
            <div
              style={{
                width: '100%',
                height: '4px',
                background: 'rgba(255,255,255,0.1)',
                borderRadius: 'var(--radius-full)',
                marginTop: 'var(--space-1)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${xpProgress * 100}%`,
                  height: '100%',
                  background: 'var(--color-success)',
                  borderRadius: 'var(--radius-full)',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>

          {/* Shield badge */}
          {shieldActive && (
            <div
              style={{
                background: 'rgba(0, 255, 136, 0.2)',
                border: '1px solid var(--color-success)',
                borderRadius: 'var(--radius-sm)',
                padding: 'var(--space-1) var(--space-3)',
                color: 'var(--color-success)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
              }}
            >
              🛡 SHIELD
            </div>
          )}
        </div>

        {/* ── Center-top: Combo multiplier ──────────────────────────────── */}
        {combo > 1 && (
          <div
            style={{
              position: 'absolute',
              top: 'var(--space-4)',
              left: '50%',
              transform: 'translateX(-50%)',
              textAlign: 'center',
            }}
          >
            <div
              className="glow"
              style={{
                color: combo >= 10 ? 'var(--color-accent)' : 'var(--color-primary)',
                fontSize: combo >= 10 ? 'var(--font-size-3xl)' : 'var(--font-size-2xl)',
                fontWeight: 900,
                lineHeight: 1,
              }}
            >
              ×{combo}
            </div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
              COMBO
            </div>

            {/* Combo expiry bar — key resets the CSS animation on each new hit */}
            <div
              style={{
                width: '80px',
                height: '3px',
                background: 'rgba(255,255,255,0.1)',
                borderRadius: '2px',
                margin: '4px auto 0',
                overflow: 'hidden',
              }}
            >
              <div
                key={combo}
                style={{
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
                  borderRadius: '2px',
                  animation: `comboExpire ${bellowsMultiplier}ms linear forwards`,
                }}
              />
            </div>
          </div>
        )}

        {/* ── Bottom-center: Skill hotkey hints ─────────────────────────── */}
        <div
          style={{
            position: 'absolute',
            bottom: 'var(--space-4)',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 'var(--space-2)',
          }}
        >
          {SKILLS.map((skill) => {
            const locked = playerLevel < skill.level;
            return (
              <div
                key={skill.key}
                style={{
                  background: 'rgba(0,0,0,0.6)',
                  border: `1px solid ${locked ? 'rgba(255,255,255,0.1)' : 'var(--color-border-active)'}`,
                  borderRadius: 'var(--radius-sm)',
                  padding: 'var(--space-1) var(--space-3)',
                  textAlign: 'center',
                  opacity: locked ? 0.4 : 1,
                }}
              >
                <div
                  style={{
                    color: 'var(--color-accent)',
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 700,
                  }}
                >
                  [{skill.key}]
                </div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
                  {skill.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
