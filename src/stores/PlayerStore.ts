import { create } from 'zustand';
import { SaveManager } from '../systems/SaveManager';

export interface UpgradeCosts {
  baseScore: number;
  autoSpark: number;
  bellows: number;
  flameShield: number;
}

export const INITIAL_COSTS: UpgradeCosts = {
  baseScore: 25,
  autoSpark: 100,
  bellows: 800,
  flameShield: 2500,
};

export const COST_MULTIPLIERS: UpgradeCosts = {
  baseScore: 1.5,
  autoSpark: 1.5,
  bellows: 2.0,
  flameShield: 1.5,
};

export const RANK_THRESHOLDS = [0, 500, 2000, 10000, 50000] as const;
export const RANK_NAMES = ['Spark', 'Ember', 'Blaze', 'Inferno', 'Maka Bosada Aag'] as const;

type GameEventType =
  'levelUp' | 'rankUp' | 'comboMilestone' | 'gameOver' | 'hitScored' | 'achievementUnlocked';
type GameEventListener = (data?: unknown) => void;

// Simple event bus for communicating with GameScene
const eventListeners = new Map<GameEventType, Set<GameEventListener>>();

export const GameEvents = {
  on(event: GameEventType, listener: GameEventListener): () => void {
    if (!eventListeners.has(event)) eventListeners.set(event, new Set());
    eventListeners.get(event)!.add(listener);
    return () => eventListeners.get(event)?.delete(listener);
  },
  emit(event: GameEventType, data?: unknown): void {
    eventListeners.get(event)?.forEach((l) => l(data));
  },
};

export interface PlayerState {
  combo: number;
  power: number;
  sessionScore: number;
  highScore: number;
  playerLevel: number;
  playerXP: number;
  currentRankIndex: number;
  shieldActive: boolean;
  baseScore: number;
  autoSparkValue: number;
  bellowsMultiplier: number;
  costs: UpgradeCosts;
  unlockedCosmetics: string[];
  novaActivationCount: number;
  // Actions
  handleHit: (entityType: string, entityMultiplier: number) => void;
  breakCombo: () => void;
  consumeShield: () => void;
  setCombo: (combo: number) => void;
  addPower: (amount: number) => void;
  addSessionScore: (amount: number) => void;
  setHighScore: (score: number) => void;
  setPlayerLevel: (level: number) => void;
  addPlayerXP: (amount: number) => void;
  setRankIndex: (index: number) => void;
  setShieldActive: (active: boolean) => void;
  deductPower: (amount: number) => void;
  updateCost: (upgrade: keyof UpgradeCosts, newCost: number) => void;
  addUnlockedCosmetic: (id: string) => void;
  incrementNovaCount: () => void;
  purchaseUpgrade: (id: keyof UpgradeCosts) => boolean;
  resetRun: () => void;
}

const INITIAL_RUN_STATE = {
  combo: 0,
  power: 0,
  sessionScore: 0,
  playerLevel: 1,
  playerXP: 0,
  currentRankIndex: 0,
  shieldActive: false,
  baseScore: 1,
  autoSparkValue: 0,
  bellowsMultiplier: 2000,
  costs: { ...INITIAL_COSTS },
  novaActivationCount: 0,
};

// Combo expiry timer handle (module-level, not in store)
let comboTimer: ReturnType<typeof setTimeout> | null = null;

function clearComboTimer() {
  if (comboTimer !== null) {
    clearTimeout(comboTimer);
    comboTimer = null;
  }
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  ...INITIAL_RUN_STATE,
  highScore: 0,
  unlockedCosmetics: [],

  handleHit(entityType: string, entityMultiplier: number) {
    const state = get();
    // FIX for combo-at-zero bug: increment combo FIRST, then compute points
    const newCombo = state.combo + 1;
    const points = Math.floor(state.baseScore * Math.max(1, newCombo) * entityMultiplier);

    set({
      combo: newCombo,
      power: state.power + points,
      sessionScore: state.sessionScore + points,
      playerXP: state.playerXP + points,
    });

    // Emit hit event so GameScene can show floating score text
    GameEvents.emit('hitScored', { points, x: 0, y: 0 });

    // Reset combo expiry timer
    clearComboTimer();
    comboTimer = setTimeout(() => {
      get().breakCombo();
    }, state.bellowsMultiplier);

    // Trigger debounced save
    SaveManager.debouncedSave();

    // Check for combo milestone (fires auto-nova at combo 15 via GameScene)
    if (newCombo >= 15) {
      GameEvents.emit('comboMilestone', { combo: newCombo });
    }

    // Check rank advancement
    const newSessionScore = state.sessionScore + points;
    const currentRankIndex = state.currentRankIndex;
    for (let i = currentRankIndex + 1; i < RANK_THRESHOLDS.length; i++) {
      if (newSessionScore >= RANK_THRESHOLDS[i]) {
        set({ currentRankIndex: i });
        GameEvents.emit('rankUp', { rankIndex: i, rankName: RANK_NAMES[i] });
        break;
      }
    }

    void entityType; // used by callers for future differentiation
  },

  breakCombo() {
    clearComboTimer();
    set({ combo: 0 });
  },

  consumeShield() {
    set({ shieldActive: false });
  },

  setCombo: (combo) => set({ combo }),
  addPower: (amount) => set((s) => ({ power: s.power + amount })),
  addSessionScore: (amount) => set((s) => ({ sessionScore: s.sessionScore + amount })),
  setHighScore: (score) => set({ highScore: score }),
  setPlayerLevel: (level) => set({ playerLevel: level }),

  addPlayerXP(amount: number) {
    const state = get();
    const newXP = state.playerXP + amount;
    const xpNeeded = 100 * Math.pow(1.5, state.playerLevel - 1);

    if (newXP >= xpNeeded) {
      const newLevel = state.playerLevel + 1;
      set({ playerXP: newXP - xpNeeded, playerLevel: newLevel });
      GameEvents.emit('levelUp', { level: newLevel });
    } else {
      set({ playerXP: newXP });
    }
  },

  setRankIndex: (index) => set({ currentRankIndex: index }),
  setShieldActive: (active) => set({ shieldActive: active }),
  deductPower: (amount) => set((s) => ({ power: Math.max(0, s.power - amount) })),
  updateCost: (upgrade, newCost) => set((s) => ({ costs: { ...s.costs, [upgrade]: newCost } })),
  addUnlockedCosmetic: (id) =>
    set((s) => ({
      unlockedCosmetics: s.unlockedCosmetics.includes(id)
        ? s.unlockedCosmetics
        : [...s.unlockedCosmetics, id],
    })),
  incrementNovaCount: () => set((s) => ({ novaActivationCount: s.novaActivationCount + 1 })),

  purchaseUpgrade(id: keyof UpgradeCosts): boolean {
    const state = get();
    const cost = state.costs[id];

    if (state.power < cost) return false;

    const newPower = state.power - cost;

    interface UpgradeUpdate {
      power: number;
      baseScore?: number;
      autoSparkValue?: number;
      bellowsMultiplier?: number;
      shieldActive?: boolean;
      costs: UpgradeCosts;
    }

    const updates: UpgradeUpdate = {
      power: newPower,
      costs: { ...state.costs, [id]: Math.ceil(cost * COST_MULTIPLIERS[id]) },
    };

    switch (id) {
      case 'baseScore':
        updates.baseScore = state.baseScore + 1;
        break;
      case 'autoSpark':
        updates.autoSparkValue = state.autoSparkValue + 1;
        break;
      case 'bellows':
        updates.bellowsMultiplier = Math.min(4000, state.bellowsMultiplier + 500);
        break;
      case 'flameShield':
        updates.shieldActive = true;
        break;
    }

    set(updates);
    SaveManager.debouncedSave();
    return true;
  },

  resetRun() {
    const { sessionScore, highScore, unlockedCosmetics } = get();
    const newHighScore = sessionScore > highScore ? sessionScore : highScore;
    clearComboTimer();
    set({
      ...INITIAL_RUN_STATE,
      highScore: newHighScore,
      unlockedCosmetics,
    });
    // Persist the new highScore
    const save = SaveManager.getCurrent();
    SaveManager.debouncedSave({ ...save, highScore: newHighScore });
  },
}));
