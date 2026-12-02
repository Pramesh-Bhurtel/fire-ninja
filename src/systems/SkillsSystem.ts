import { usePlayerStore } from '../stores/PlayerStore';
import { useGameStore } from '../stores/GameStore';
import { Spawner } from './Spawner';
import { AudioManager } from '../audio/AudioManager';

// Skill definitions
interface SkillDef {
  id: string;
  displayName: string;
  keybind: string;
  minLevel: number;
  baseCost: number;
}

export const SKILL_DEFS: SkillDef[] = [
  { id: 'fireNova', displayName: 'Fire Nova', keybind: 'A', minLevel: 1, baseCost: 500 },
  { id: 'timeFreeze', displayName: 'Time Freeze', keybind: 'S', minLevel: 5, baseCost: 1000 },
  { id: 'meteorShower', displayName: 'Meteor Shower', keybind: 'D', minLevel: 10, baseCost: 1500 },
  { id: 'spiritBlade', displayName: 'Spirit Blade', keybind: 'W', minLevel: 15, baseCost: 4000 },
];

// Cost per activation (can be upgraded later; for now fixed)
const SKILL_COSTS: Record<string, number> = {
  fireNova: 500,
  timeFreeze: 1000,
  meteorShower: 1500,
  spiritBlade: 4000,
};

/** Shared pre-activation guard. Returns true if skill can fire. */
function canActivate(skillId: string): boolean {
  const def = SKILL_DEFS.find((s) => s.id === skillId)!;
  const { playerLevel, power, deductPower } = usePlayerStore.getState();
  const cost = SKILL_COSTS[skillId];

  if (playerLevel < def.minLevel) {
    console.log(`[Skills] 🔒 Reach Level ${def.minLevel}!`);
    // Floating text wired in Task 20 — emit via GameEvents
    return false;
  }
  if (power < cost) {
    console.log('[Skills] Not enough Power');
    return false;
  }
  deductPower(cost);
  return true;
}

let spawnerRef: Spawner | null = null;

export const SkillsSystem = {
  /** Must be called from GameScene.create() with the Spawner instance */
  setSpawner(spawner: Spawner): void {
    spawnerRef = spawner;
  },

  fireNova(): void {
    // Auto-nova from combo-15 bypasses cost (called with free=true)
    const store = usePlayerStore.getState();
    const def = SKILL_DEFS.find((s) => s.id === 'fireNova')!;

    if (store.playerLevel < def.minLevel) {
      console.log(`[Skills] 🔒 Reach Level ${def.minLevel}!`);
      return;
    }
    if (store.power < SKILL_COSTS.fireNova) {
      console.log('[Skills] Not enough Power');
      return;
    }
    store.deductPower(SKILL_COSTS.fireNova);

    if (!spawnerRef) return;
    const actives = spawnerRef.getAllActiveEntities().filter((e) => e.entityType !== 'bomb');

    if (actives.length === 0) {
      // Refund — nothing to nova
      store.addPower(SKILL_COSTS.fireNova);
      console.log('[Skills] Nothing to nova!');
      return;
    }

    // Batch-award points for all hit entities using current combo
    let totalPoints = 0;
    for (const e of actives) {
      const mult = e.entityType === 'star' ? 5 : 1;
      const points = Math.floor(store.baseScore * Math.max(1, store.combo) * mult);
      totalPoints += points;
      e.deactivate();
    }
    store.addPower(totalPoints);
    store.addSessionScore(totalPoints);
    store.incrementNovaCount();

    AudioManager.playSound('boom');
    console.log('[Skills] 🔥 FIRE ULTIMATE! Points:', totalPoints);
  },

  fireNovaFree(): void {
    // Auto-nova triggered by combo milestone — no cost deduction
    if (!spawnerRef) return;
    const store = usePlayerStore.getState();
    const actives = spawnerRef.getAllActiveEntities().filter((e) => e.entityType !== 'bomb');
    if (actives.length === 0) return;

    let totalPoints = 0;
    for (const e of actives) {
      const mult = e.entityType === 'star' ? 5 : 1;
      const points = Math.floor(store.baseScore * Math.max(1, store.combo) * mult);
      totalPoints += points;
      e.deactivate();
    }
    store.addPower(totalPoints);
    store.addSessionScore(totalPoints);
    store.incrementNovaCount();
    AudioManager.playSound('boom');
  },

  timeFreeze(): void {
    if (!canActivate('timeFreeze')) return;
    const gameStore = useGameStore.getState();
    if (gameStore.isTimeFrozen) {
      // Already frozen — restore cost (canActivate already deducted it)
      usePlayerStore.getState().addPower(SKILL_COSTS.timeFreeze);
      return;
    }

    gameStore.setTimeFrozen(true);
    AudioManager.playSound('click2');
    console.log('[Skills] ❄ FREEZE ❄');

    setTimeout(() => {
      useGameStore.getState().setTimeFrozen(false);
      console.log('[Skills] Freeze expired');
    }, 5000);
  },

  meteorShower(): void {
    if (!canActivate('meteorShower')) return;
    if (!spawnerRef) return;

    spawnerRef.noBombs = true;
    AudioManager.playSound('boom');
    console.log('[Skills] ☄ METEOR!');

    let count = 0;
    const interval = setInterval(() => {
      spawnerRef!.spawnFireball();
      count++;
      if (count >= 10) {
        clearInterval(interval);
        spawnerRef!.noBombs = false;
      }
    }, 120);
  },

  spiritBlade(): void {
    if (!canActivate('spiritBlade')) return;
    const gameStore = useGameStore.getState();
    gameStore.setAutoSlashActive(true);
    AudioManager.playSound('click3');
    console.log('[Skills] ⚔ SPIRIT BLADE ⚔');

    setTimeout(() => {
      useGameStore.getState().setAutoSlashActive(false);
      console.log('[Skills] Blade faded');
    }, 5000);
  },
};
