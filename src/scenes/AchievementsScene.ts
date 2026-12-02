import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';

export class AchievementsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AchievementsScene' });
  }

  create() {
    // Signal React to show the Achievements overlay
    useGameStore.getState().setCurrentScene('AchievementsScene');
  }
}
