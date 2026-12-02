import { Entity } from '../entities/Entity';
import { Bomb } from '../entities/Bomb';
import { useGameStore } from '../stores/GameStore';
import { usePlayerStore } from '../stores/PlayerStore';

export class PhysicsSystem {
  private viewportHeight: number;

  constructor(viewportHeight: number) {
    this.viewportHeight = viewportHeight;
  }

  updateViewportHeight(h: number): void {
    this.viewportHeight = h;
  }

  /**
   * Update all active entity positions by delta-time.
   * - Skips position update when isTimeFrozen === true (rendering loop stays active).
   * - Applies sinusoidal horizontal drift to Bomb entities.
   * - Calls auto-slash pass if autoSlashActive.
   * - Deactivates entities that fall below the viewport.
   */
  update(entities: Entity[], delta: number, pools: Map<Entity, () => void>): void {
    const { isTimeFrozen, autoSlashActive } = useGameStore.getState();

    for (const entity of entities) {
      if (!entity.isActive) continue;

      if (!isTimeFrozen) {
        // Apply gravity and velocity
        entity.vy += entity.gravity * delta;
        entity.y += entity.vy * delta;
        entity.x += entity.vx * delta;

        // Bomb sinusoidal horizontal drift
        if (entity instanceof Bomb) {
          entity.elapsed += delta / 1000;
          entity.x =
            entity.spawnX +
            Math.sin(2 * Math.PI * 0.3 * entity.elapsed + entity.oscillationPhase) * 40;
        }
      }

      // Auto-slash pass: hits all non-Bomb, non-PowerUpOrb entities on the way down
      if (
        autoSlashActive &&
        entity.vy > 0 &&
        entity.entityType !== 'bomb' &&
        entity.entityType !== 'powerup'
      ) {
        entity.onHit();
      }

      // Deactivate entities that fall below the viewport
      if (entity.y - entity.radius > this.viewportHeight + 50) {
        const releaseCallback = pools.get(entity);
        if (releaseCallback) {
          // Non-bomb exit breaks combo
          if (entity.entityType !== 'bomb') {
            usePlayerStore.getState().breakCombo();
          }
          entity.deactivate();
          pools.delete(entity);
        }
      }
    }
  }
}
