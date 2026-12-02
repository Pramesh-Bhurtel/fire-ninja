import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SettingsScene' });
  }

  create() {
    // Signal React to show the Settings overlay
    useGameStore.getState().setCurrentScene('SettingsScene');
  }
}
