import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';
import { useARStore } from '../stores/ARStore';
import { usePlayerStore } from '../stores/PlayerStore';
import { Spawner } from '../systems/Spawner';
import { PhysicsSystem } from '../systems/PhysicsSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { AutoSparkSystem } from '../systems/AutoSparkSystem';

export class ARModeScene extends Phaser.Scene {
  private videoElement: HTMLVideoElement | null = null;
  private handTracker: import('../ar/HandTracker').HandTracker | null = null;
  private arCollisionBridge: typeof import('../ar/ARCollisionBridge').ARCollisionBridge | null =
    null;
  private spawner!: Spawner;
  private physicsSystem!: PhysicsSystem;
  private collisionSystem!: CollisionSystem;
  private autoSparkSystem!: AutoSparkSystem;
  private prevLandmarks: import('../stores/ARStore').HandLandmarks | null = null;
  private lastLandmarkTime = 0;
  private slashPath: Array<{ x: number; y: number }> = [];
  private isPointerDown = false;

  constructor() {
    super({ key: 'ARModeScene' });
  }

  async create() {
    useGameStore.getState().setGamePhase('ar');
    useGameStore.getState().setCurrentScene('ARModeScene');
    useARStore.getState().setCameraPermission('unknown');

    const { width, height } = this.scale;

    // Dark background behind transparent canvas
    this.add.rectangle(width / 2, height / 2, width, height, 0x0c0c0c);

    // Show loading state via store
    useARStore.getState().setTrackerReady(false);

    // Initialize game systems (AR mode runs same gameplay as GameScene)
    this.spawner = new Spawner(this);
    this.physicsSystem = new PhysicsSystem(height);
    this.collisionSystem = new CollisionSystem();
    this.autoSparkSystem = new AutoSparkSystem();

    // Request camera access
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });

      useARStore.getState().setCameraPermission('granted');

      // Create video element that sits behind the Phaser canvas
      this.videoElement = document.createElement('video');
      this.videoElement.srcObject = stream;
      this.videoElement.autoplay = true;
      this.videoElement.playsInline = true;
      this.videoElement.muted = true;
      this.videoElement.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        object-fit: cover; z-index: -1; transform: scaleX(-1);
      `;
      document.body.appendChild(this.videoElement);
      await this.videoElement.play().catch(() => {});

      // Initialize hand tracker
      try {
        const { HandTracker } = await import('../ar/HandTracker');
        const { ARCollisionBridge } = await import('../ar/ARCollisionBridge');

        this.handTracker = new HandTracker();
        this.arCollisionBridge = ARCollisionBridge;

        ARCollisionBridge.setCollisionSystem(this.collisionSystem);

        await this.handTracker.start(this.videoElement);
      } catch {
        console.warn('[ARModeScene] Hand tracking unavailable — falling back to pointer input');
      }
    } catch (err) {
      console.warn('[ARModeScene] Camera access denied or unavailable:', err);
      useARStore.getState().setCameraPermission('denied');
    }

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

    // Back button
    const back = this.add
      .text(width / 2, height * 0.92, '← BACK TO MENU', {
        fontSize: '18px',
        color: '#fff',
        backgroundColor: 'rgba(12,12,12,0.8)',
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(50)
      .setInteractive({ useHandCursor: true });

    back.on('pointerdown', () => {
      this.shutdown();
      this.scene.start('MainMenuScene');
    });

    // Space key to go back
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', () => {
      this.shutdown();
      this.scene.start('MainMenuScene');
    });

    usePlayerStore.getState().resetRun();
    useGameStore.getState().setGamePhase('playing');
  }

  update(_time: number, delta: number): void {
    if (useGameStore.getState().gamePhase !== 'playing') return;

    // Process hand landmarks for gestures
    const landmarks = useARStore.getState().lastLandmarks;
    if (landmarks && this.arCollisionBridge) {
      const now = performance.now();
      const deltaMs = now - this.lastLandmarkTime;
      this.lastLandmarkTime = now;

      if (this.prevLandmarks) {
        // Dynamic import already resolved — use bridge directly
        // (detectSwipe/detectPinch are lightweight synchronous calls)
        import('../ar/GestureRecognizer')
          .then(({ detectSwipe, detectPinch }) => {
            const swipe = detectSwipe(
              landmarks,
              this.prevLandmarks!,
              deltaMs,
              this.scale.width,
              this.scale.height
            );
            if (swipe) this.arCollisionBridge!.processSwipe(swipe);
            if (detectPinch(landmarks)) this.arCollisionBridge!.processPinch();
          })
          .catch(() => {});
      }
      this.prevLandmarks = landmarks;
    }

    const entities = this.spawner.getAllActiveEntities();
    const poolMap = this.spawner.getPoolMap();

    // Keep ARCollisionBridge entities in sync for gesture-driven hits
    if (this.arCollisionBridge) {
      this.arCollisionBridge.setActiveEntities(entities);
    }

    this.physicsSystem.update(entities, delta, poolMap);
    this.collisionSystem.update(this.slashPath, entities);
    this.spawner.tick(delta, usePlayerStore.getState().sessionScore);
    this.autoSparkSystem.tick(delta);
  }

  shutdown(): void {
    // Stop hand tracker and release camera
    if (this.handTracker) {
      this.handTracker.stop();
      this.handTracker = null;
    }
    // Remove video element
    if (this.videoElement) {
      if (this.videoElement.srcObject) {
        const stream = this.videoElement.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
      }
      this.videoElement.remove();
      this.videoElement = null;
    }
    useARStore.getState().setTrackerReady(false);
    useARStore.getState().setLastLandmarks(null);
  }
}
