import Phaser from 'phaser';

export type EntityType = 'fireball' | 'star' | 'bomb' | 'powerup';
export type PowerUpType = 'fire' | 'slow' | 'shield' | 'burst';

export abstract class Entity extends Phaser.GameObjects.Arc {
  id: string;
  vx: number = 0;
  vy: number = 0;
  gravity: number = 0.5; // pixels per ms² — will be tuned per entity type
  radius: number = 24;
  isActive: boolean = false;
  isHit: boolean = false;
  entityType: EntityType = 'fireball';
  spawnX: number = 0; // used for Bomb oscillation
  elapsed: number = 0; // seconds elapsed since spawn, used for sinusoidal drift

  constructor(scene: Phaser.Scene, entityType: EntityType) {
    super(scene, 0, 0, 24, 0, 360, false, 0xff4500, 1);
    this.id = `${entityType}-${Math.random().toString(36).slice(2, 9)}`;
    this.entityType = entityType;
    this.setActive(false).setVisible(false);
  }

  /** Activate and position this entity for a new spawn cycle. */
  spawn(x: number, y: number, vx: number, vy: number): void {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.spawnX = x;
    this.elapsed = 0;
    this.isHit = false;
    this.isActive = true;
    this.setActive(true).setVisible(true);
  }

  /** Return this entity to the pool. */
  deactivate(): void {
    this.isActive = false;
    this.isHit = false;
    this.setActive(false).setVisible(false);
  }

  /** Called when a slash gesture intersects this entity. Override in subclasses. */
  abstract onHit(): void;
}
