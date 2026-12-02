import Phaser from 'phaser';
import { Entity } from './Entity';
import { usePlayerStore } from '../stores/PlayerStore';

export class Star extends Entity {
  readonly scoreMultiplier = 5;
  rotationSpeed: number = 0.003; // radians per ms

  constructor(scene: Phaser.Scene) {
    super(scene, 'star');
    this.radius = 20;
    this.gravity = 0.0003;
    this.setFillStyle(0xffcc00); // golden yellow
    this.setRadius(20);
  }

  onHit(): void {
    if (this.isHit) return;
    this.isHit = true;
    usePlayerStore.getState().handleHit('star', this.scoreMultiplier);
    this.deactivate();
  }
}
