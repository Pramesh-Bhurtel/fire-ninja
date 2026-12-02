import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';

// Resolves to the configured Vite base (e.g. '/fire-ninja/' on GitHub Pages, '/' locally)
const BASE = import.meta.env.BASE_URL;

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Progress bar only — audio is loaded by AudioManager below, not via Phaser's loader
    const { width, height } = this.scale;
    const bar = this.add.graphics();
    this.load.on('progress', (value: number) => {
      bar.clear();
      bar.fillStyle(0xff4500, 1);
      bar.fillRect(width * 0.1, height / 2 - 10, width * 0.8 * value, 20);
    });
  }

  create() {
    // Preload audio into AudioManager pools.
    // AudioContext is created here but will be suspended until the first
    // user gesture; the gesture-unlock listeners attached by AudioManager
    // will resume it automatically.
    Promise.all([
      AudioManager.preload('boom', `${BASE}assets/audio/boom.mp3`),
      AudioManager.preload('boomx', `${BASE}assets/audio/boomx.mp3`),
      AudioManager.preload('click', `${BASE}assets/audio/click.mp3`),
      AudioManager.preload('click2', `${BASE}assets/audio/click2.mp3`),
      AudioManager.preload('click3', `${BASE}assets/audio/click3.mp3`),
    ]).catch((err) => console.warn('[BootScene] Audio preload error:', err));

    this.scene.start('MainMenuScene');
  }
}
