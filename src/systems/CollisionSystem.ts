import { Entity } from '../entities/Entity';
import { testSegmentCircle } from '../utils/geometry';

export interface SlashPoint {
  x: number;
  y: number;
}

export class CollisionSystem {
  /**
   * Test a slash path (array of consecutive points) against all active entities.
   * Calls entity.onHit() on the FIRST segment intersection per entity.
   * The entity.isHit guard ensures onHit() fires at most once per spawn cycle.
   *
   * @param slashPath - Array of pointer positions captured during this frame's drag
   * @param entities  - All active entities to test against
   */
  update(slashPath: SlashPoint[], entities: Entity[]): void {
    if (slashPath.length < 2) return;

    for (const entity of entities) {
      if (!entity.isActive || entity.isHit) continue;

      // Test each consecutive segment in the slash path
      for (let i = 0; i < slashPath.length - 1; i++) {
        const a = slashPath[i];
        const b = slashPath[i + 1];

        if (testSegmentCircle(a.x, a.y, b.x, b.y, entity.x, entity.y, entity.radius)) {
          entity.onHit();
          break; // Stop testing further segments for this entity (single-hit guarantee)
        }
      }
    }
  }
}
