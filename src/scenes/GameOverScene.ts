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

    // NOTE: restart / main-menu navigation is owned by the React GameOver
    // overlay (src/ui/screens/GameOver.tsx). Interactive Phaser buttons must
    // NOT be created here — Phaser 4 receives window-level pointer input, so
    // canvas buttons fire on clicks intended for the overlay above the canvas.
  }
}
