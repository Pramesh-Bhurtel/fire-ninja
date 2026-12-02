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

    // NOTE: navigation is owned by the React MainMenu overlay (src/ui/screens/MainMenu.tsx).
    // Interactive Phaser buttons must NOT be created here: Phaser 4 receives
    // window-level pointer input, so canvas buttons at the same screen
    // coordinates as React UI fire on clicks intended for the overlay
    // (e.g. the React "← Back" button overlapping the canvas ACHIEVEMENTS
    // button caused Settings → Back to navigate to Achievements).
  }
}
