import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { GameScene } from '../scenes/GameScene';
import { PauseScene } from '../scenes/PauseScene';
import { GameOverScene } from '../scenes/GameOverScene';
import { SettingsScene } from '../scenes/SettingsScene';
import { AchievementsScene } from '../scenes/AchievementsScene';
import { ARModeScene } from '../scenes/ARModeScene';

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || window.innerWidth,
    height: parent.clientHeight || window.innerHeight,
    backgroundColor: 'transparent',
    transparent: true,
    scene: [
      BootScene,
      MainMenuScene,
      GameScene,
      PauseScene,
      GameOverScene,
      SettingsScene,
      AchievementsScene,
      ARModeScene,
    ],
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 }, debug: false },
    },
    fps: { target: 60, forceSetTimeOut: false },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  });
}
