import { usePlayerStore } from '../stores/PlayerStore';
import { useGameStore } from '../stores/GameStore';

/**
 * Awards passive power income (Auto-Spark upgrade) every 1000ms
 * while the game is in the 'playing' state.
 */
export class AutoSparkSystem {
  private accumulated = 0;
  private readonly INTERVAL_MS = 1000;

  /**
   * Called from GameScene.update() every frame with delta time in ms.
   */
  tick(delta: number): void {
    const { gamePhase } = useGameStore.getState();
    if (gamePhase !== 'playing') return;

    this.accumulated += delta;
    if (this.accumulated >= this.INTERVAL_MS) {
      this.accumulated -= this.INTERVAL_MS;
      const { autoSparkValue, addPower, addSessionScore } = usePlayerStore.getState();
      if (autoSparkValue > 0) {
        addPower(autoSparkValue);
        addSessionScore(autoSparkValue);
      }
    }
  }

  reset(): void {
    this.accumulated = 0;
  }
}
