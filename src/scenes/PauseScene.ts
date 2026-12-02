import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PauseScene' });
  }

  create() {
    useGameStore.getState().setGamePhase('paused');

    // Resume on Space
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', () => {
      this.resumeGame();
    });

    // Semi-transparent overlay
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5);
    this.add
      .text(width / 2, height / 2 - 40, '⏸ PAUSED', { fontSize: '36px', color: '#ff4500' })
      .setOrigin(0.5);
    this.add
      .text(width / 2, height / 2 + 10, 'Press SPACE to resume', {
        fontSize: '16px',
        color: '#aaa',
      })
      .setOrigin(0.5);
  }

  resumeGame() {
    useGameStore.getState().setGamePhase('playing');
    this.scene.resume('GameScene');
    this.scene.stop('PauseScene');
  }
}
