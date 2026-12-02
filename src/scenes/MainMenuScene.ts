import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create() {
    useGameStore.getState().setGamePhase('menu');
    useGameStore.getState().setCurrentScene('MainMenuScene');

    const { width, height } = this.scale;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0c0c0c);

    // Title
    this.add
      .text(width / 2, height * 0.2, '🔥 FIRE NINJA', {
        fontSize: '48px',
        color: '#ff4500',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.3, 'Maka Bosada Aag', {
        fontSize: '20px',
        color: '#ff8c00',
      })
      .setOrigin(0.5);

    // Navigation buttons
    this.createButton(width / 2, height * 0.5, '▶  PLAY', () => {
      this.scene.start('GameScene');
    });

    this.createButton(width / 2, height * 0.6, '📷  AR MODE', () => {
      this.scene.start('ARModeScene');
    });

    this.createButton(width / 2, height * 0.7, '⚙  SETTINGS', () => {
      this.scene.start('SettingsScene');
    });

    this.createButton(width / 2, height * 0.8, '🏆  ACHIEVEMENTS', () => {
      this.scene.start('AchievementsScene');
    });
  }

  private createButton(x: number, y: number, label: string, onClick: () => void) {
    const btn = this.add
      .text(x, y, label, {
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#1a0a00',
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ color: '#ff4500' }));
    btn.on('pointerout', () => btn.setStyle({ color: '#ffffff' }));
    btn.on('pointerdown', onClick);
    return btn;
  }
}
