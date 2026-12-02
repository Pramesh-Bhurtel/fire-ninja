/**
 * Integration test: Shop purchase flow
 *
 * Validates the full purchase lifecycle:
 *   - power is deducted by the initial cost
 *   - upgrade stat increments correctly
 *   - next cost is updated using the multiplier formula
 *   - SaveManager.debouncedSave is called
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { usePlayerStore, INITIAL_COSTS, COST_MULTIPLIERS } from '../../src/stores/PlayerStore';
import { SaveManager } from '../../src/systems/SaveManager';

// Suppress the debouncedSave timer side-effects in tests
vi.mock('../../src/systems/SaveManager', () => ({
  SaveManager: {
    debouncedSave: vi.fn(),
    getCurrent: vi.fn(() => ({
      version: 1,
      highScore: 0,
      runHistory: [],
      achievements: {},
      unlockedCosmetics: [],
      settings: {
        masterVolume: 1.0,
        sfxVolume: 1.0,
        musicVolume: 0.8,
        activeCosmetics: [],
      },
      meta: { totalPlayTimeSeconds: 0 },
    })),
    save: vi.fn(),
    load: vi.fn(),
  },
}));

describe('Shop purchase flow — baseScore upgrade', () => {
  beforeEach(() => {
    // Reset store to a clean run state before each test
    usePlayerStore.getState().resetRun();
    vi.clearAllMocks();
  });

  afterEach(() => {
    usePlayerStore.getState().resetRun();
  });

  it('deducts power by the initial cost (25) on first purchase', () => {
    // Give the player enough power
    usePlayerStore.setState({ power: 100 });

    const result = usePlayerStore.getState().purchaseUpgrade('baseScore');

    expect(result).toBe(true);
    expect(usePlayerStore.getState().power).toBe(100 - INITIAL_COSTS.baseScore); // 75
  });

  it('increments baseScore by 1 after purchasing the upgrade', () => {
    usePlayerStore.setState({ power: 100 });
    const initialBaseScore = usePlayerStore.getState().baseScore;

    usePlayerStore.getState().purchaseUpgrade('baseScore');

    expect(usePlayerStore.getState().baseScore).toBe(initialBaseScore + 1);
  });

  it('updates the next cost using the multiplier formula', () => {
    usePlayerStore.setState({ power: 100 });
    const initialCost = usePlayerStore.getState().costs.baseScore;

    usePlayerStore.getState().purchaseUpgrade('baseScore');

    const expectedNextCost = Math.ceil(initialCost * COST_MULTIPLIERS.baseScore);
    expect(usePlayerStore.getState().costs.baseScore).toBe(expectedNextCost);
  });

  it('calls SaveManager.debouncedSave after a successful purchase', () => {
    usePlayerStore.setState({ power: 100 });

    usePlayerStore.getState().purchaseUpgrade('baseScore');

    expect(SaveManager.debouncedSave).toHaveBeenCalledOnce();
  });

  it('returns false and makes no changes when power is insufficient', () => {
    usePlayerStore.setState({ power: 10 }); // Less than 25 required
    const stateBefore = {
      power: usePlayerStore.getState().power,
      baseScore: usePlayerStore.getState().baseScore,
      cost: usePlayerStore.getState().costs.baseScore,
    };

    const result = usePlayerStore.getState().purchaseUpgrade('baseScore');

    expect(result).toBe(false);
    expect(usePlayerStore.getState().power).toBe(stateBefore.power);
    expect(usePlayerStore.getState().baseScore).toBe(stateBefore.baseScore);
    expect(usePlayerStore.getState().costs.baseScore).toBe(stateBefore.cost);
    expect(SaveManager.debouncedSave).not.toHaveBeenCalled();
  });

  it('allows successive purchases with escalating costs', () => {
    // First purchase: costs 25, next costs ceil(25 * 1.5) = 38
    usePlayerStore.setState({ power: 1000 });

    usePlayerStore.getState().purchaseUpgrade('baseScore');
    expect(usePlayerStore.getState().baseScore).toBe(2);
    const secondCost = usePlayerStore.getState().costs.baseScore;
    expect(secondCost).toBe(Math.ceil(INITIAL_COSTS.baseScore * COST_MULTIPLIERS.baseScore));

    usePlayerStore.getState().purchaseUpgrade('baseScore');
    expect(usePlayerStore.getState().baseScore).toBe(3);
    expect(usePlayerStore.getState().costs.baseScore).toBe(
      Math.ceil(secondCost * COST_MULTIPLIERS.baseScore)
    );
  });
});
