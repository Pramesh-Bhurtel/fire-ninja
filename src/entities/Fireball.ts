import Phaser from 'phaser';
import { Entity } from './Entity';
import { usePlayerStore } from '../stores/PlayerStore';

export class Fireball extends Entity {
  readonly scoreMultiplier = 1;

  constructor(scene: Phaser.Scene) {
    super(scene, 'fireball');
    this.radius = 24;
    this.gravity = 0.0004; // pixels per ms²
    this.setFillStyle(0xff4500); // orange-red
    this.setRadius(24);
  }

  onHit(): void {
    if (this.isHit) return;
    this.isHit = true;
    usePlayerStore.getState().handleHit('fireball', this.scoreMultiplier);
    this.deactivate();
  }
}
