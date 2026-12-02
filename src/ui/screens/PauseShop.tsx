import type React from 'react';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { usePlayerStore } from '../../stores/PlayerStore';
import { SkillsSystem } from '../../systems/SkillsSystem';
import { SaveManager } from '../../systems/SaveManager';

const UPGRADE_ITEMS = [
  {
    id: 'baseScore' as const,
    label: 'Base Fire',
    desc: 'Score +1 per hit',
    initialCost: 25,
    mult: 1.5,
  },
  {
    id: 'autoSpark' as const,
    label: 'Auto-Spark',
    desc: '+1 power/sec passively',
    initialCost: 100,
    mult: 1.5,
  },
  {
    id: 'bellows' as const,
    label: 'Bellows',
    desc: 'Combo window +0.5s (max 4s)',
    initialCost: 800,
    mult: 2.0,
  },
  {
    id: 'flameShield' as const,
    label: 'Flame Shield',
    desc: 'Block one bomb hit',
    initialCost: 2500,
    mult: 1.5,
  },
];

const SKILL_ITEMS = [
  { id: 'fireNova', label: '🔥 Fire Nova', keybind: 'A', cost: 500, minLevel: 1 },
  { id: 'timeFreeze', label: '❄ Time Freeze', keybind: 'S', cost: 1000, minLevel: 5 },
  { id: 'meteorShower', label: '☄ Meteor Shower', keybind: 'D', cost: 1500, minLevel: 10 },
  { id: 'spiritBlade', label: '⚔ Spirit Blade', keybind: 'W', cost: 4000, minLevel: 15 },
];

export function PauseShop({ onResume }: { onResume: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { power, costs, shieldActive, playerLevel, purchaseUpgrade } = usePlayerStore();

  // Animate panel in from the right
  useEffect(() => {
    if (panelRef.current) {
      gsap.fromTo(panelRef.current, { x: '100%' }, { x: '0%', duration: 0.3, ease: 'power3.out' });
    }
  }, []);

  function handleResume() {
    if (panelRef.current) {
      gsap.to(panelRef.current, {
        x: '110%',
        duration: 0.25,
        ease: 'power2.in',
        onComplete: onResume,
      });
    } else {
      onResume();
    }
  }

  function handleWipeData() {
    if (window.confirm('⚠️ This will permanently delete ALL your progress. Are you sure?')) {
      SaveManager.clear().then(() => window.location.reload());
    }
  }

  function castSkill(id: string) {
    switch (id) {
      case 'fireNova':
        SkillsSystem.fireNova();
        break;
      case 'timeFreeze':
        SkillsSystem.timeFreeze();
        break;
      case 'meteorShower':
        SkillsSystem.meteorShower();
        break;
      case 'spiritBlade':
        SkillsSystem.spiritBlade();
        break;
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--z-modal)' as React.CSSProperties['zIndex'],
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={handleResume}
        style={{ flex: 1, background: 'rgba(0,0,0,0.4)', cursor: 'pointer' }}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        style={{
          width: 'clamp(300px, 90vw, 380px)',
          height: '100%',
          background: 'rgba(14, 7, 2, 0.98)',
          borderLeft: '1px solid var(--color-border)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          padding: 'var(--space-6)',
          gap: 'var(--space-6)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ color: 'var(--color-primary)', margin: 0, fontSize: 'var(--font-size-xl)' }}>
            ⏸ Shop
          </h2>
          <div
            style={{
              color: 'var(--color-accent)',
              fontWeight: 700,
              fontSize: 'var(--font-size-lg)',
            }}
          >
            ⚡ {power.toLocaleString()}
          </div>
        </div>

        {/* Resume button */}
        <button className="btn-fire" onClick={handleResume} style={{ width: '100%' }}>
          ▶ RESUME
        </button>

        {/* Upgrades section */}
        <div>
          <h3
            style={{
              color: 'var(--color-secondary)',
              margin: '0 0 12px',
              fontSize: 'var(--font-size-base)',
            }}
          >
            UPGRADES
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {UPGRADE_ITEMS.map((item) => {
              const cost = costs[item.id];
              const canAfford = power >= cost;
              const isShield = item.id === 'flameShield';
              const alreadyActive = isShield && shieldActive;

              return (
                <div
                  key={item.id}
                  className="glass-panel"
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div
                      style={{
                        color: 'var(--color-text)',
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: 700,
                      }}
                    >
                      {item.label}
                    </div>
                    <div
                      style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}
                    >
                      {item.desc}
                    </div>
                  </div>
                  {alreadyActive ? (
                    <span
                      style={{
                        color: 'var(--color-success)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 700,
                      }}
                    >
                      🛡 Active
                    </span>
                  ) : (
                    <button
                      onClick={() => purchaseUpgrade(item.id)}
                      disabled={!canAfford}
                      className="btn-fire"
                      style={{
                        padding: 'var(--space-1) var(--space-3)',
                        fontSize: 'var(--font-size-xs)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ⚡ {cost.toLocaleString()}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Skills section */}
        <div>
          <h3
            style={{
              color: 'var(--color-secondary)',
              margin: '0 0 12px',
              fontSize: 'var(--font-size-base)',
            }}
          >
            SKILLS
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {SKILL_ITEMS.map((skill) => {
              const locked = playerLevel < skill.minLevel;
              const canAfford = power >= skill.cost;
              return (
                <div
                  key={skill.id}
                  className="glass-panel"
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    opacity: locked ? 0.5 : 1,
                  }}
                >
                  <div>
                    <div
                      style={{
                        color: 'var(--color-text)',
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: 700,
                      }}
                    >
                      {skill.label}{' '}
                      <span style={{ color: 'var(--color-text-dim)', fontWeight: 400 }}>
                        [{skill.keybind}]
                      </span>
                    </div>
                    {locked && (
                      <div
                        style={{ color: 'var(--color-danger)', fontSize: 'var(--font-size-xs)' }}
                      >
                        🔒 Requires Level {skill.minLevel}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => castSkill(skill.id)}
                    disabled={locked || !canAfford}
                    className="btn-fire"
                    style={{
                      padding: 'var(--space-1) var(--space-3)',
                      fontSize: 'var(--font-size-xs)',
                    }}
                  >
                    {locked ? `🔒 Lvl ${skill.minLevel}` : `⚡ ${skill.cost}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Danger zone */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: 'var(--space-6)',
            borderTop: '1px solid rgba(255,0,0,0.2)',
          }}
        >
          <button
            onClick={handleWipeData}
            style={{
              width: '100%',
              background: 'transparent',
              border: '1px solid var(--color-danger)',
              color: 'var(--color-danger)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-2)',
              cursor: 'pointer',
              fontSize: 'var(--font-size-xs)',
            }}
          >
            ⚠️ Wipe All Data
          </button>
        </div>
      </div>
    </div>
  );
}
