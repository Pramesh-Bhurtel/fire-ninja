import Phaser from 'phaser';
import { Entity } from './Entity';
import { usePlayerStore, GameEvents } from '../stores/PlayerStore';
import { useGameStore } from '../stores/GameStore';

export class Bomb extends Entity {
  oscillationPhase: number = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, 'bomb');
    this.radius = 26;
    this.gravity = 0.00035;
    this.setFillStyle(0x222222); // dark gray
    this.setRadius(26);
    this.setStrokeStyle(3, 0xff0000); // red border
    this.oscillationPhase = Math.random() * Math.PI * 2;
  }

  onHit(): void {
    if (this.isHit) return;
    this.isHit = true;

    const { shieldActive, setShieldActive } = usePlayerStore.getState();

    if (shieldActive) {
      // Shield absorbs the bomb hit
      setShieldActive(false);
      this.deactivate();
      return;
    }

    // No shield — trigger game over
    this.deactivate();
    useGameStore.getState().setGamePhase('gameOver');
    GameEvents.emit('gameOver', {});
  }
}
