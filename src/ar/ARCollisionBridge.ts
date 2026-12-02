import { CollisionSystem } from '../systems/CollisionSystem';
import { SkillsSystem } from '../systems/SkillsSystem';
import { Entity } from '../entities/Entity';
import type { SwipeGesture } from './GestureRecognizer';

let _cs: CollisionSystem | null = null;
let _entities: Entity[] = [];

export const ARCollisionBridge = {
  setCollisionSystem(cs: CollisionSystem): void {
    _cs = cs;
  },

  setActiveEntities(entities: Entity[]): void {
    _entities = entities;
  },

  /**
   * Feed a detected swipe gesture into the CollisionSystem as a two-point slash path.
   */
  processSwipe(swipe: SwipeGesture): void {
    if (!_cs) return;
    _cs.update(
      [
        { x: swipe.ax, y: swipe.ay },
        { x: swipe.bx, y: swipe.by },
      ],
      _entities
    );
  },

  /**
   * Fire a pinch gesture — activates the Fire Nova skill.
   */
  processPinch(): void {
    SkillsSystem.fireNova();
  },
};
