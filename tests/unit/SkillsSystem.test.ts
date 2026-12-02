/**
 * Unit tests for SkillsSystem
 *
 * Covers:
 * - Power deduction on successful activation of each skill
 * - Fire Nova refund when no active targets exist
 * - Time Freeze no-stack: second activation while frozen is a no-op
 * - Level-lock: skill called below minimum level does not deduct Power
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import fc from 'fast-check';

// ─── Shared mutable state that tests read / write ───────────────────────────
let playerState = buildDefaultPlayerState();
let gameState = buildDefaultGameState();

function buildDefaultPlayerState() {
  return {
    power: 10_000,
    playerLevel: 20,
    combo: 5,
    baseScore: 1,
    deductPower: vi.fn((amount: number) => {
      playerState.power = Math.max(0, playerState.power - amount);
    }),
    addPower: vi.fn((amount: number) => {
      playerState.power += amount;
    }),
    addSessionScore: vi.fn(),
    incrementNovaCount: vi.fn(),
  };
}

function buildDefaultGameState() {
  return {
    isTimeFrozen: false,
    setTimeFrozen: vi.fn((v: boolean) => {
      gameState.isTimeFrozen = v;
    }),
    setAutoSlashActive: vi.fn(),
  };
}

// ─── Mock modules before importing SkillsSystem ─────────────────────────────
vi.mock('../../src/stores/PlayerStore', () => ({
  usePlayerStore: {
    getState: () => playerState,
  },
}));

vi.mock('../../src/stores/GameStore', () => ({
  useGameStore: {
    getState: () => gameState,
  },
}));

vi.mock('../../src/audio/AudioManager', () => ({
  AudioManager: {
    playSound: vi.fn(),
  },
}));

// Import after mocks are in place
import { SkillsSystem, SKILL_DEFS } from '../../src/systems/SkillsSystem';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function makeEntity(type: string) {
  return { entityType: type, deactivate: vi.fn() };
}

/** Install a fake Spawner whose active entities can be controlled per test. */
function setActiveEntities(entities: ReturnType<typeof makeEntity>[]) {
  SkillsSystem.setSpawner({
    getAllActiveEntities: () => entities as never,
    spawnFireball: vi.fn(),
    noBombs: false,
  } as never);
}

function resetStores(overrides: Partial<typeof playerState> = {}) {
  playerState = { ...buildDefaultPlayerState(), ...overrides };
  gameState = buildDefaultGameState();
}

// ─────────────────────────────────────────────────────────────────────────────

describe('SkillsSystem — Fire Nova', () => {
  beforeEach(() => {
    resetStores();
    vi.useFakeTimers();
  });

  it('deducts 500 Power when active entities are present', () => {
    setActiveEntities([makeEntity('fireball'), makeEntity('fireball')]);

    SkillsSystem.fireNova();

    // Cost of 500 is always deducted exactly once regardless of point award
    expect(playerState.deductPower).toHaveBeenCalledTimes(1);
    expect(playerState.deductPower).toHaveBeenCalledWith(500);
  });

  it('refunds 500 Power when no active entities exist', () => {
    setActiveEntities([]);
    const before = playerState.power;

    SkillsSystem.fireNova();

    // Cost was deducted then refunded → net zero change
    expect(playerState.power).toBe(before);
  });

  it('does not deduct Power when player level is below minimum (1)', () => {
    resetStores({ playerLevel: 0 });
    setActiveEntities([makeEntity('fireball')]);
    const before = playerState.power;

    SkillsSystem.fireNova();

    expect(playerState.deductPower).not.toHaveBeenCalled();
    expect(playerState.power).toBe(before);
  });

  it('does not deduct Power when Power is insufficient', () => {
    resetStores({ power: 100 }); // fireNova costs 500
    setActiveEntities([makeEntity('fireball')]);

    SkillsSystem.fireNova();

    expect(playerState.deductPower).not.toHaveBeenCalled();
  });

  it('bomb entities are excluded from nova targets', () => {
    const bomb = makeEntity('bomb');
    const fireball = makeEntity('fireball');
    setActiveEntities([bomb, fireball]);

    SkillsSystem.fireNova();

    expect(bomb.deactivate).not.toHaveBeenCalled();
    expect(fireball.deactivate).toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe('SkillsSystem — Time Freeze', () => {
  beforeEach(() => {
    resetStores();
    vi.useFakeTimers();
  });

  it('deducts 1000 Power on first activation', () => {
    SkillsSystem.timeFreeze();

    expect(playerState.deductPower).toHaveBeenCalledWith(1000);
    expect(gameState.setTimeFrozen).toHaveBeenCalledWith(true);
  });

  it('no-op when already frozen — no additional Power deducted', () => {
    // First call: freeze activates
    SkillsSystem.timeFreeze();
    const powerAfterFirst = playerState.power;
    vi.clearAllMocks();
    // Fake the game state being frozen (simulate what setTimeFrozen does)
    gameState.isTimeFrozen = true;

    // Second call: should refund and bail
    SkillsSystem.timeFreeze();

    // canActivate deducted cost, then SkillsSystem refunded it immediately
    expect(playerState.power).toBe(powerAfterFirst);
  });

  it('restores isTimeFrozen to false after 5 seconds', () => {
    SkillsSystem.timeFreeze();
    expect(gameState.isTimeFrozen).toBe(true);

    vi.advanceTimersByTime(5000);

    expect(gameState.setTimeFrozen).toHaveBeenLastCalledWith(false);
  });

  it('does not deduct Power when player level is below minimum (5)', () => {
    resetStores({ playerLevel: 4 });
    const before = playerState.power;

    SkillsSystem.timeFreeze();

    expect(playerState.deductPower).not.toHaveBeenCalled();
    expect(playerState.power).toBe(before);
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe('SkillsSystem — Meteor Shower', () => {
  beforeEach(() => {
    resetStores();
    vi.useFakeTimers();
  });

  it('deducts 1500 Power on activation', () => {
    const mockSpawner = {
      getAllActiveEntities: () => [],
      spawnFireball: vi.fn(),
      noBombs: false,
    };
    SkillsSystem.setSpawner(mockSpawner as never);
    const before = playerState.power;

    SkillsSystem.meteorShower();

    expect(playerState.deductPower).toHaveBeenCalledWith(1500);
    expect(playerState.power).toBe(before - 1500);
  });

  it('spawns 10 fireballs over time', () => {
    const mockSpawner = {
      getAllActiveEntities: () => [],
      spawnFireball: vi.fn(),
      noBombs: false,
    };
    SkillsSystem.setSpawner(mockSpawner as never);

    SkillsSystem.meteorShower();
    vi.advanceTimersByTime(10 * 120 + 50);

    expect(mockSpawner.spawnFireball).toHaveBeenCalledTimes(10);
  });

  it('does not deduct Power when player level is below minimum (10)', () => {
    resetStores({ playerLevel: 9 });
    const before = playerState.power;

    SkillsSystem.meteorShower();

    expect(playerState.deductPower).not.toHaveBeenCalled();
    expect(playerState.power).toBe(before);
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe('SkillsSystem — Spirit Blade', () => {
  beforeEach(() => {
    resetStores();
    vi.useFakeTimers();
  });

  it('deducts 4000 Power on activation', () => {
    const before = playerState.power;

    SkillsSystem.spiritBlade();

    expect(playerState.deductPower).toHaveBeenCalledWith(4000);
    expect(playerState.power).toBe(before - 4000);
  });

  it('enables autoSlashActive', () => {
    SkillsSystem.spiritBlade();

    expect(gameState.setAutoSlashActive).toHaveBeenCalledWith(true);
  });

  it('disables autoSlashActive after 5 seconds', () => {
    SkillsSystem.spiritBlade();
    vi.advanceTimersByTime(5000);

    expect(gameState.setAutoSlashActive).toHaveBeenLastCalledWith(false);
  });

  it('does not deduct Power when player level is below minimum (15)', () => {
    resetStores({ playerLevel: 14 });
    const before = playerState.power;

    SkillsSystem.spiritBlade();

    expect(playerState.deductPower).not.toHaveBeenCalled();
    expect(playerState.power).toBe(before);
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe('SkillsSystem — level-lock rejection (all skills)', () => {
  it.each(SKILL_DEFS.map((d) => [d.id, d.minLevel, d.displayName] as const))(
    '%s is rejected when playerLevel is minLevel-1 (%i)',
    (_id, minLevel, _displayName) => {
      resetStores({ playerLevel: minLevel - 1 });
      setActiveEntities([makeEntity('fireball')]);
      const before = playerState.power;

      switch (_id) {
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

      expect(playerState.deductPower).not.toHaveBeenCalled();
      expect(playerState.power).toBe(before);
    }
  );
});

// ─────────────────────────────────────────────────────────────────────────────

describe('SkillsSystem — property: Power never goes negative after any skill activation', () => {
  /**
   * Validates: Requirements for skill power costs
   *
   * For any initial Power amount in [0, 10000], activating fireNova should
   * never leave playerState.power below zero.
   */
  it('fireNova never produces negative Power', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10_000 }), (initialPower) => {
        resetStores({ power: initialPower });
        setActiveEntities([makeEntity('fireball')]);

        SkillsSystem.fireNova();

        expect(playerState.power).toBeGreaterThanOrEqual(0);
      })
    );
  });

  it('timeFreeze never produces negative Power', () => {
    vi.useFakeTimers();
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10_000 }), (initialPower) => {
        resetStores({ power: initialPower });
        gameState.isTimeFrozen = false;

        SkillsSystem.timeFreeze();

        expect(playerState.power).toBeGreaterThanOrEqual(0);
      })
    );
    vi.useRealTimers();
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe('SkillsSystem — fireNovaFree (auto-nova, no cost)', () => {
  beforeEach(() => {
    resetStores();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('fireNovaFree is a no-op when no spawnerRef is set', () => {
    // Temporarily remove spawner
    SkillsSystem.setSpawner(null as never);
    const before = playerState.power;

    SkillsSystem.fireNovaFree();

    expect(playerState.power).toBe(before);
    // Restore spawner for other tests
    setActiveEntities([]);
  });

  it('fireNovaFree is a no-op when no active entities exist', () => {
    setActiveEntities([]);
    const before = playerState.power;

    SkillsSystem.fireNovaFree();

    expect(playerState.power).toBe(before);
  });

  it('fireNovaFree deactivates all non-bomb entities without deducting Power', () => {
    const fireball = makeEntity('fireball');
    const star = makeEntity('star');
    const bomb = makeEntity('bomb');
    setActiveEntities([fireball, star, bomb]);

    const before = playerState.power;
    SkillsSystem.fireNovaFree();

    // bombs are excluded
    expect(bomb.deactivate).not.toHaveBeenCalled();
    expect(fireball.deactivate).toHaveBeenCalled();
    expect(star.deactivate).toHaveBeenCalled();

    // No cost deducted — power should have increased (points awarded)
    expect(playerState.power).toBeGreaterThanOrEqual(before);
    expect(playerState.deductPower).not.toHaveBeenCalled();
  });
});
