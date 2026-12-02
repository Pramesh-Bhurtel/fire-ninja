import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Audio assets
    this.load.audio('boom', '/assets/audio/boom.mp3');
    this.load.audio('boomx', '/assets/audio/boomx.mp3');
    this.load.audio('click', '/assets/audio/click.mp3');
    this.load.audio('click2', '/assets/audio/click2.mp3');
    this.load.audio('click3', '/assets/audio/click3.mp3');

    // Progress bar
    const { width, height } = this.scale;
    const bar = this.add.graphics();
    this.load.on('progress', (value: number) => {
      bar.clear();
      bar.fillStyle(0xff4500, 1);
      bar.fillRect(width * 0.1, height / 2 - 10, width * 0.8 * value, 20);
    });
  }

  create() {
    // Preload audio into AudioManager pools
    Promise.all([
      AudioManager.preload('boom', '/assets/audio/boom.mp3'),
      AudioManager.preload('boomx', '/assets/audio/boomx.mp3'),
      AudioManager.preload('click', '/assets/audio/click.mp3'),
      AudioManager.preload('click2', '/assets/audio/click2.mp3'),
      AudioManager.preload('click3', '/assets/audio/click3.mp3'),
    ]).catch((err) => console.warn('[BootScene] Audio preload error:', err));

    this.scene.start('MainMenuScene');
  }
}
