import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';
import { useARStore } from '../stores/ARStore';
import { usePlayerStore } from '../stores/PlayerStore';
import { Spawner } from '../systems/Spawner';
import { PhysicsSystem } from '../systems/PhysicsSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { AutoSparkSystem } from '../systems/AutoSparkSystem';
import { detectSwipe, detectPinch } from '../ar/GestureRecognizer';
import { ARCollisionBridge } from '../ar/ARCollisionBridge';

export class ARModeScene extends Phaser.Scene {
  private handTracker: import('../ar/HandTracker').HandTracker | null = null;
  private spawner!: Spawner;
  private physicsSystem!: PhysicsSystem;
  private collisionSystem!: CollisionSystem;
  private autoSparkSystem!: AutoSparkSystem;
  private prevLandmarks: import('../stores/ARStore').HandLandmarks | null = null;
  private lastLandmarkTime = 0;
  private slashPath: Array<{ x: number; y: number }> = [];
  private isPointerDown = false;
  private cameraInitialising = false;

  constructor() {
    super({ key: 'ARModeScene' });
  }

  create() {
    useGameStore.getState().setGamePhase('ar');
    useGameStore.getState().setCurrentScene('ARModeScene');

    // Reset AR state for a fresh entry
    useARStore.getState().setCameraPermission('unknown');
    useARStore.getState().setARMode('setup');
    useARStore.getState().setTrackerReady(false);
    useARStore.getState().setLastLandmarks(null);

    const { width, height } = this.scale;

    // Dark background behind transparent canvas
    this.add.rectangle(width / 2, height / 2, width, height, 0x0c0c0c);

    // Initialize game systems
    this.spawner = new Spawner(this);
    this.physicsSystem = new PhysicsSystem(height);
    this.collisionSystem = new CollisionSystem();
    this.autoSparkSystem = new AutoSparkSystem();

    // Wire ARCollisionBridge to this scene's CollisionSystem
    ARCollisionBridge.setCollisionSystem(this.collisionSystem);

    // Pointer input (fallback and hybrid support)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.isPointerDown = true;
      this.slashPath = [{ x: pointer.x, y: pointer.y }];
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isPointerDown) {
        this.slashPath.push({ x: pointer.x, y: pointer.y });
        if (this.slashPath.length > 20) this.slashPath.shift();
      }
    });
    this.input.on('pointerup', () => {
      this.isPointerDown = false;
      this.slashPath = [];
    });

    // NOTE: No interactive canvas buttons here — navigation is owned by the
    // React overlays (ARModeSetup / ARModeHUD) so canvas input never
    // collides with overlay buttons (same invariant as MainMenu/GameOver).
    // The Space key remains as a keyboard-only escape hatch.
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', () => {
      this.shutdown();
      this.scene.start('MainMenuScene');
    });

    usePlayerStore.getState().resetRun();
    // Stay in 'ar' phase until the user grants camera access and MediaPipe is ready.
    // The React ARModeSetup overlay is shown while gamePhase === 'ar'.
  }

  /**
   * Called by App.tsx (via the ARModeSetup "Start AR" button) to trigger camera
   * permission on a confirmed user gesture and then boot MediaPipe.
   */
  async initCamera(): Promise<void> {
    if (this.cameraInitialising) return;
    this.cameraInitialising = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });

      useARStore.getState().setCameraPermission('granted');

      // Boot hand tracker — it creates the <video> element and starts the RAF loop.
      try {
        const { HandTracker } = await import('../ar/HandTracker');
        this.handTracker = new HandTracker();
        await this.handTracker.start(stream);
      } catch (trackerErr) {
        console.warn(
          '[ARModeScene] Hand tracking unavailable — falling back to pointer input:',
          trackerErr
        );
        // Even without hand tracking, allow the game to run with pointer input.
        useARStore.getState().setARMode('active');
      }

      // Transition to playing — ARModeSetup hides itself once permission === 'granted'
      // and ARModeHUD becomes the active overlay.
      useGameStore.getState().setGamePhase('playing');
    } catch (err) {
      console.warn('[ARModeScene] Camera access denied or unavailable:', err);
      useARStore.getState().setCameraPermission('denied');
    } finally {
      this.cameraInitialising = false;
    }
  }

  update(_time: number, delta: number): void {
    if (useGameStore.getState().gamePhase !== 'playing') return;

    // Process hand landmarks for gestures
    const landmarks = useARStore.getState().lastLandmarks;
    if (landmarks) {
      const now = performance.now();
      const deltaMs = now - this.lastLandmarkTime;
      this.lastLandmarkTime = now;

      if (this.prevLandmarks) {
        const swipe = detectSwipe(
          landmarks,
          this.prevLandmarks,
          deltaMs,
          this.scale.width,
          this.scale.height
        );
        if (swipe) ARCollisionBridge.processSwipe(swipe);
        if (detectPinch(landmarks)) ARCollisionBridge.processPinch();
      }
      this.prevLandmarks = landmarks;
    }

    const entities = this.spawner.getAllActiveEntities();
    const poolMap = this.spawner.getPoolMap();

    // Keep ARCollisionBridge entities in sync for gesture-driven hits
    ARCollisionBridge.setActiveEntities(entities);

    this.physicsSystem.update(entities, delta, poolMap);
    this.collisionSystem.update(this.slashPath, entities);
    this.spawner.tick(delta, usePlayerStore.getState().sessionScore);
    this.autoSparkSystem.tick(delta);
  }

  shutdown(): void {
    if (this.handTracker) {
      this.handTracker.stop();
      this.handTracker = null;
    }
    useARStore.getState().setTrackerReady(false);
    useARStore.getState().setARMode('setup');
    useARStore.getState().setLastLandmarks(null);
  }
}
