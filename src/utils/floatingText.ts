import Phaser from 'phaser';

/**
 * Spawns a floating text label at (x, y) in the given scene,
 * animates it upward 50px and fades it out over 1 second,
 * then destroys it. Clamps position to stay within viewport.
 */
export function spawnFloatingText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color = '#ffffff',
  fontSize = '20px'
): void {
  const { width, height } = scene.scale;

  // Clamp to stay on screen
  const clampedX = Math.max(40, Math.min(width - 40, x));
  const clampedY = Math.max(60, Math.min(height - 60, y));

  const label = scene.add
    .text(clampedX, clampedY, text, {
      fontSize,
      color,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    })
    .setOrigin(0.5)
    .setDepth(100);

  // Animate: move up 50px, fade out over 1000ms
  scene.tweens.add({
    targets: label,
    y: clampedY - 50,
    alpha: 0,
    duration: 1000,
    ease: 'Power2',
    onComplete: () => label.destroy(),
  });
}

/**
 * Screen shake utility using Phaser camera.
 */
export function screenShake(scene: Phaser.Scene, intensity = 0.01, duration = 300): void {
  scene.cameras.main.shake(duration, intensity);
}

/**
 * Screen flash utility.
 */
export function screenFlash(scene: Phaser.Scene, color = 0xffffff, duration = 200): void {
  scene.cameras.main.flash(duration, (color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff);
}
