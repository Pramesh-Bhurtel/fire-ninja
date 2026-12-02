import { create } from 'zustand';

export type GamePhase = 'booting' | 'menu' | 'playing' | 'paused' | 'gameOver' | 'ar';

interface GameState {
  gamePhase: GamePhase;
  isTimeFrozen: boolean;
  autoSlashActive: boolean;
  currentSceneKey: string;
  spawnRate: number;
  frameTime: number;
  particleBudget: 30 | 15;
  // Actions
  setGamePhase: (phase: GamePhase) => void;
  setTimeFrozen: (frozen: boolean) => void;
  setAutoSlashActive: (active: boolean) => void;
  setCurrentScene: (key: string) => void;
  setSpawnRate: (rate: number) => void;
  setFrameTime: (ms: number) => void;
  setParticleBudget: (budget: 30 | 15) => void;
}

export const useGameStore = create<GameState>((set) => ({
  gamePhase: 'booting',
  isTimeFrozen: false,
  autoSlashActive: false,
  currentSceneKey: 'BootScene',
  spawnRate: 1500,
  frameTime: 16.67,
  particleBudget: 30,
  setGamePhase: (phase) => set({ gamePhase: phase }),
  setTimeFrozen: (frozen) => set({ isTimeFrozen: frozen }),
  setAutoSlashActive: (active) => set({ autoSlashActive: active }),
  setCurrentScene: (key) => set({ currentSceneKey: key }),
  setSpawnRate: (rate) => set({ spawnRate: rate }),
  setFrameTime: (ms) => set({ frameTime: ms }),
  setParticleBudget: (budget) => set({ particleBudget: budget }),
}));
