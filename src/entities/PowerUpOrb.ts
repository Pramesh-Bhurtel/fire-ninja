import Phaser from 'phaser';
import { Entity, PowerUpType } from './Entity';
import { usePlayerStore } from '../stores/PlayerStore';
import { useGameStore } from '../stores/GameStore';

const ORB_COLORS: Record<PowerUpType, number> = {
  fire: 0xff6600, // orange — score multiplier
  slow: 0x00ccff, // cyan — time freeze
  shield: 0x00ff88, // green — shield
  burst: 0xffff00, // yellow — instant bonus
};

export class PowerUpOrb extends Entity {
  powerUpType: PowerUpType = 'fire';

  constructor(scene: Phaser.Scene) {
    super(scene, 'powerup');
    this.radius = 20;
    this.gravity = 0.00025;
    this.setRadius(20);
  }

  spawn(x: number, y: number, vx: number, vy: number, type?: PowerUpType): void {
    this.powerUpType = type ?? this.randomPowerUpType();
    this.setFillStyle(ORB_COLORS[this.powerUpType]);
    super.spawn(x, y, vx, vy);
  }

  private randomPowerUpType(): PowerUpType {
    const types: PowerUpType[] = ['fire', 'slow', 'shield', 'burst'];
    return types[Math.floor(Math.random() * types.length)];
  }

  onHit(): void {
    if (this.isHit) return;
    this.isHit = true;

    const store = usePlayerStore.getState();
    const gameStore = useGameStore.getState();

    switch (this.powerUpType) {
      case 'fire':
        // Temporary score multiplier effect — apply via combo boost
        store.addPower(50);
        store.addSessionScore(50);
        break;
      case 'slow':
        // Time freeze — set isTimeFrozen for 5 seconds
        gameStore.setTimeFrozen(true);
        setTimeout(() => gameStore.setTimeFrozen(false), 5000);
        break;
      case 'shield':
        store.setShieldActive(true);
        break;
      case 'burst':
        // Flat bonus
        store.addPower(100);
        store.addSessionScore(100);
        break;
    }

    store.handleHit('powerup', 1);
    this.deactivate();
  }
}
