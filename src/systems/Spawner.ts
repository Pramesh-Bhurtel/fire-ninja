import Phaser from 'phaser';
import { Entity } from '../entities/Entity';
import { Fireball } from '../entities/Fireball';
import { Star } from '../entities/Star';
import { Bomb } from '../entities/Bomb';
import { PowerUpOrb } from '../entities/PowerUpOrb';
import { PowerUpType } from '../entities/Entity';
import { ObjectPool } from './ObjectPool';
import { useGameStore } from '../stores/GameStore';

export interface EntityWeights {
  fireball: number;
  star: number;
  bomb: number;
  powerup: number;
}

export interface DifficultyTier {
  minScore: number;
  spawnIntervalMs: number;
  weights: EntityWeights;
}

export type EntityType = 'fireball' | 'star' | 'bomb' | 'powerup';

// Default difficulty tiers
export const DEFAULT_TIERS: DifficultyTier[] = [
  {
    minScore: 0,
    spawnIntervalMs: 1500,
    weights: { fireball: 0.67, star: 0.15, bomb: 0.1, powerup: 0.08 },
  },
  {
    minScore: 2000,
    spawnIntervalMs: 1200,
    weights: { fireball: 0.65, star: 0.15, bomb: 0.12, powerup: 0.08 },
  },
  {
    minScore: 5000,
    spawnIntervalMs: 900,
    weights: { fireball: 0.63, star: 0.14, bomb: 0.14, powerup: 0.09 },
  },
  {
    minScore: 10000,
    spawnIntervalMs: 600,
    weights: { fireball: 0.6, star: 0.14, bomb: 0.17, powerup: 0.09 },
  },
  {
    minScore: 20000,
    spawnIntervalMs: 400,
    weights: { fireball: 0.6, star: 0.13, bomb: 0.18, powerup: 0.09 },
  },
];

/**
 * Compute spawn interval using linear interpolation between 1500ms (score=0) and 400ms (score=10000).
 */
export function computeInterval(score: number): number {
  return Math.max(400, 1500 - (score / 10000) * 1100);
}

export class Spawner {
  private accumulated = 0;
  private currentInterval: number;
  private pools: {
    fireball: ObjectPool<Fireball>;
    star: ObjectPool<Star>;
    bomb: ObjectPool<Bomb>;
    powerup: ObjectPool<PowerUpOrb>;
  };
  private scene: Phaser.Scene;
  private viewportWidth: number;
  noBombs = false; // Override flag for Meteor Shower skill

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.viewportWidth = scene.scale.width;
    this.currentInterval = 1500;

    // Initialize pools (20 instances each, expand by 10)
    this.pools = {
      fireball: new ObjectPool(() => {
        const e = new Fireball(this.scene);
        this.scene.add.existing(e);
        return e;
      }),
      star: new ObjectPool(() => {
        const e = new Star(this.scene);
        this.scene.add.existing(e);
        return e;
      }),
      bomb: new ObjectPool(() => {
        const e = new Bomb(this.scene);
        this.scene.add.existing(e);
        return e;
      }),
      powerup: new ObjectPool(() => {
        const e = new PowerUpOrb(this.scene);
        this.scene.add.existing(e);
        return e;
      }),
    };
  }

  updateViewportWidth(w: number): void {
    this.viewportWidth = w;
  }

  /**
   * Called every frame with the delta time in ms.
   * Fires a spawn when accumulated time exceeds current interval.
   */
  tick(delta: number, currentScore: number): void {
    this.accumulated += delta;
    this.currentInterval = computeInterval(currentScore);
    useGameStore.getState().setSpawnRate(this.currentInterval);

    if (this.accumulated >= this.currentInterval) {
      this.accumulated -= this.currentInterval;
      this.spawnEntity(currentScore);
    }
  }

  /**
   * Force-spawn a fireball (used by Meteor Shower skill).
   */
  spawnFireball(): void {
    this.spawnSpecificType('fireball');
  }

  private spawnEntity(score: number): void {
    const type = this.selectEntityType(score);
    this.spawnSpecificType(type);
  }

  private spawnSpecificType(type: EntityType): void {
    const margin = 60;
    const x = margin + Math.random() * (this.viewportWidth - margin * 2);
    // Initial upward velocity (pixels per ms)
    const vy = -(0.4 + Math.random() * 0.3); // upward
    const vx = (Math.random() - 0.5) * 0.1; // slight horizontal drift

    switch (type) {
      case 'fireball': {
        const e = this.pools.fireball.acquire();
        e.spawn(x, -30, vx, vy);
        break;
      }
      case 'star': {
        const e = this.pools.star.acquire();
        e.spawn(x, -30, vx, vy);
        break;
      }
      case 'bomb': {
        if (this.noBombs) {
          // Fall back to fireball when noBombs is active
          const e = this.pools.fireball.acquire();
          e.spawn(x, -30, vx, vy);
        } else {
          const e = this.pools.bomb.acquire();
          e.spawn(x, -30, vx, vy);
        }
        break;
      }
      case 'powerup': {
        const e = this.pools.powerup.acquire();
        const types: PowerUpType[] = ['fire', 'slow', 'shield', 'burst'];
        const pType = types[Math.floor(Math.random() * types.length)];
        e.spawn(x, -30, vx, vy, pType);
        break;
      }
    }
  }

  /**
   * Select entity type based on configurable weighted probabilities.
   */
  selectEntityType(score: number): EntityType {
    const tier = this.getTierForScore(score);
    const weights = tier.weights;
    const r = Math.random();
    let cumulative = 0;

    if ((cumulative += weights.fireball) > r) return 'fireball';
    if ((cumulative += weights.star) > r) return 'star';
    if ((cumulative += weights.bomb) > r) return 'bomb';
    return 'powerup';
  }

  private getTierForScore(score: number): DifficultyTier {
    let best = DEFAULT_TIERS[0];
    for (const tier of DEFAULT_TIERS) {
      if (score >= tier.minScore) best = tier;
    }
    return best;
  }

  /** Get all active entities across all pools (for PhysicsSystem). */
  getAllActiveEntities(): Entity[] {
    return [
      ...this.pools.fireball.getActive(),
      ...this.pools.star.getActive(),
      ...this.pools.bomb.getActive(),
      ...this.pools.powerup.getActive(),
    ];
  }

  /** Get the pool map for PhysicsSystem deactivation callbacks. */
  getPoolMap(): Map<Entity, () => void> {
    const map = new Map<Entity, () => void>();
    for (const entity of this.pools.fireball.getActive()) {
      map.set(entity, () => this.pools.fireball.release(entity));
    }
    for (const entity of this.pools.star.getActive()) {
      map.set(entity, () => this.pools.star.release(entity));
    }
    for (const entity of this.pools.bomb.getActive()) {
      map.set(entity, () => this.pools.bomb.release(entity));
    }
    for (const entity of this.pools.powerup.getActive()) {
      map.set(entity, () => this.pools.powerup.release(entity));
    }
    return map;
  }

  /** Reset spawner state (called on game restart). */
  reset(): void {
    this.accumulated = 0;
    this.noBombs = false;
  }
}
