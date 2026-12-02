import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';
import { usePlayerStore, RANK_NAMES } from '../stores/PlayerStore';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create() {
    useGameStore.getState().setGamePhase('gameOver');

    const { width, height } = this.scale;
    const { sessionScore, highScore, currentRankIndex } = usePlayerStore.getState();

    this.add.rectangle(width / 2, height / 2, width, height, 0x0c0c0c);

    this.add
      .text(width / 2, height * 0.2, 'GAME OVER', {
        fontSize: '48px',
        color: '#ff0000',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.35, `Score: ${sessionScore}`, {
        fontSize: '28px',
        color: '#ff4500',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.44, `Best: ${highScore}`, {
        fontSize: '20px',
        color: '#ff8c00',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.53, `Rank: ${RANK_NAMES[currentRankIndex]}`, {
        fontSize: '20px',
        color: '#ffcc00',
      })
      .setOrigin(0.5);

    // Restart button
    this.createButton(width / 2, height * 0.68, '🔄 RESTART', () => {
      usePlayerStore.getState().resetRun();
      this.scene.start('GameScene');
    });

    // Main menu button
    this.createButton(width / 2, height * 0.8, '🏠 MAIN MENU', () => {
      usePlayerStore.getState().resetRun();
      this.scene.start('MainMenuScene');
    });
  }

  private createButton(x: number, y: number, label: string, onClick: () => void) {
    const btn = this.add
      .text(x, y, label, {
        fontSize: '22px',
        color: '#ffffff',
        backgroundColor: '#1a0a00',
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ color: '#ff4500' }));
    btn.on('pointerout', () => btn.setStyle({ color: '#ffffff' }));
    btn.on('pointerdown', onClick);
    return btn;
  }
}
