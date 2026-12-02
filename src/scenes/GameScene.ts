import Phaser from 'phaser';
import { useGameStore } from '../stores/GameStore';
import { usePlayerStore, GameEvents } from '../stores/PlayerStore';
import { SaveManager } from '../systems/SaveManager';
import { SkillsSystem } from '../systems/SkillsSystem';
import { Spawner } from '../systems/Spawner';
import { PhysicsSystem } from '../systems/PhysicsSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { spawnFloatingText, screenShake, screenFlash } from '../utils/floatingText';
import { AutoSparkSystem } from '../systems/AutoSparkSystem';
import { AchievementSystem } from '../systems/AchievementSystem';

const LONG_FRAME_THRESHOLD_MS = 20;
const LONG_FRAME_CONSECUTIVE_LIMIT = 10;

export class GameScene extends Phaser.Scene {
  private slashPath: Array<{ x: number; y: number }> = [];
  private isPointerDown = false;
  private longFrameCount = 0;
  private goodFrameCount = 0;
  private frameBuffer: number[] = [];
  private readonly FRAME_BUFFER_SIZE = 60;
  private _eventUnsubs: Array<() => void> = [];
  private spawner!: Spawner;
  private physicsSystem!: PhysicsSystem;
  private collisionSystem!: CollisionSystem;
  private autoSparkSystem!: AutoSparkSystem;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    useGameStore.getState().setGamePhase('playing');
    useGameStore.getState().setCurrentScene('GameScene');

    const { width, height } = this.scale;

    // Dark background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0c0c0c);

    // HUD placeholder text (will be replaced by React HUD in Task 28)
    this.add.text(16, 16, 'Fire Ninja — Game Running', { fontSize: '14px', color: '#ff4500' });

    // Pointer input for slashing
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.isPointerDown = true;
      this.slashPath = [{ x: pointer.x, y: pointer.y }];
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isPointerDown) {
        this.slashPath.push({ x: pointer.x, y: pointer.y });
        // Keep the trail at max 20 points
        if (this.slashPath.length > 20) {
          this.slashPath.shift();
        }
      }
    });

    this.input.on('pointerup', () => {
      this.isPointerDown = false;
      this.slashPath = [];
    });

    // Space key for pause
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', () => {
      this.scene.pause('GameScene');
      this.scene.launch('PauseScene');
      useGameStore.getState().setGamePhase('paused');
    });

    // Skill keyboard shortcuts (A, S, D, W)
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.A).on('down', () => {
      SkillsSystem.fireNova();
    });
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.S).on('down', () => {
      SkillsSystem.timeFreeze();
    });
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D).on('down', () => {
      SkillsSystem.meteorShower();
    });
    this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.W).on('down', () => {
      SkillsSystem.spiritBlade();
    });

    // Initialize game systems
    this.spawner = new Spawner(this);
    this.physicsSystem = new PhysicsSystem(this.scale.height);
    this.collisionSystem = new CollisionSystem();
    this.autoSparkSystem = new AutoSparkSystem();
    SkillsSystem.setSpawner(this.spawner);

    // Handle window resize
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      this.cameras.main.setSize(gameSize.width, gameSize.height);
    });

    // Subscribe to level-up events
    let lastAutoNovaTrigger = 0;

    const unsubLevelUp = GameEvents.on('levelUp', (data) => {
      const { level } = data as { level: number };
      console.log(`[GameScene] Level up! Now level ${level}`);
      spawnFloatingText(
        this,
        this.scale.width / 2,
        this.scale.height / 2 - 80,
        `LEVEL UP! ${level}`,
        '#00ff88',
        '28px'
      );
      screenFlash(this, 0x00ff88, 300);
      AchievementSystem.evaluate(usePlayerStore.getState());
    });

    // Subscribe to rank-up events
    const unsubRankUp = GameEvents.on('rankUp', (data) => {
      const { rankName } = data as { rankName: string };
      console.log(`[GameScene] Rank up! Now: ${rankName}`);
      spawnFloatingText(
        this,
        this.scale.width / 2,
        this.scale.height / 2 - 100,
        `RANK UP!\n${rankName}`,
        '#ffcc00',
        '32px'
      );
      screenShake(this, 0.015, 500);
      screenFlash(this, 0xff4500, 400);
      AchievementSystem.evaluate(usePlayerStore.getState());
    });

    // Subscribe to combo milestone (auto-nova at combo 15)
    const unsubCombo = GameEvents.on('comboMilestone', (data) => {
      const { combo } = data as { combo: number };
      if (combo >= 15) {
        const now = Date.now();
        if (now - lastAutoNovaTrigger > 3000) {
          lastAutoNovaTrigger = now;
          SkillsSystem.fireNovaFree();
        }
      }
    });

    // Subscribe to game-over event emitted by Bomb.onHit()
    const unsubGameOver = GameEvents.on('gameOver', () => {
      this.handleGameOver();
    });

    // Subscribe to hit-scored events (show floating +N text)
    const unsubHit = GameEvents.on('hitScored', (data) => {
      const { points } = data as { points: number; x: number; y: number };
      const cx = this.scale.width / 2 + (Math.random() - 0.5) * 200;
      const cy = this.scale.height / 2 + (Math.random() - 0.5) * 100;
      this.showFloatingScore(cx, cy, points);
      // Evaluate achievements after each scoring event
      AchievementSystem.evaluate(usePlayerStore.getState());
    });

    this._eventUnsubs = [unsubLevelUp, unsubRankUp, unsubCombo, unsubGameOver, unsubHit];
  }

  update(_time: number, delta: number): void {
    // Frame time monitoring
    this.updateFrameBuffer(delta);

    if (useGameStore.getState().gamePhase !== 'playing') return;

    const entities = this.spawner.getAllActiveEntities();
    const poolMap = this.spawner.getPoolMap();

    this.physicsSystem.update(entities, delta, poolMap);
    this.collisionSystem.update(this.slashPath, entities);
    this.autoSparkSystem.tick(delta);
    this.spawner.tick(delta, usePlayerStore.getState().sessionScore);
  }

  private updateFrameBuffer(delta: number) {
    this.frameBuffer.push(delta);
    if (this.frameBuffer.length > this.FRAME_BUFFER_SIZE) {
      this.frameBuffer.shift();
    }

    if (delta > LONG_FRAME_THRESHOLD_MS) {
      this.longFrameCount++;
      if (this.longFrameCount > LONG_FRAME_CONSECUTIVE_LIMIT) {
        console.warn(
          `[GameScene] Long frame detected: ${delta.toFixed(1)}ms (${this.longFrameCount} consecutive)`
        );
      }
    } else {
      this.longFrameCount = 0;
    }

    // Expose rolling average to store for adaptive quality (Task 37)
    if (this.frameBuffer.length === this.FRAME_BUFFER_SIZE) {
      const avg = this.frameBuffer.reduce((a, b) => a + b, 0) / this.FRAME_BUFFER_SIZE;
      useGameStore.getState().setFrameTime(avg);

      // Adaptive quality
      const { particleBudget, setParticleBudget } = useGameStore.getState();
      if (avg > 18 && particleBudget !== 15) {
        setParticleBudget(15);
        console.log('[GameScene] Adaptive quality: reduced particle budget to 15');
      } else if (avg < 14 && particleBudget !== 30) {
        // Only restore after sustained good performance (tracked via counter)
        this.goodFrameCount = (this.goodFrameCount ?? 0) + 1;
        if (this.goodFrameCount >= 60) {
          setParticleBudget(30);
          this.goodFrameCount = 0;
          console.log('[GameScene] Adaptive quality: restored particle budget to 30');
        }
      } else {
        this.goodFrameCount = 0;
      }
    }
  }

  /** Called by game-over logic (Task 19) */
  handleGameOver(): void {
    const store = usePlayerStore.getState();

    // Append run to history before reset
    const runSummary = {
      score: store.sessionScore,
      levelReached: store.playerLevel,
      rankIndex: store.currentRankIndex,
      date: new Date().toISOString(),
    };

    // Update save with new run history and high score
    const save = SaveManager.getCurrent();
    const newHistory = [runSummary, ...save.runHistory].slice(0, 10);
    SaveManager.debouncedSave({
      ...save,
      highScore: Math.max(save.highScore, store.sessionScore),
      runHistory: newHistory,
    });

    // Reset player state
    store.resetRun();

    useGameStore.getState().setGamePhase('gameOver');
    this.scene.start('GameOverScene');
  }

  /** Called by restart button (Task 19) */
  restartGame() {
    usePlayerStore.getState().resetRun();
    this.scene.restart();
  }

  /** Show a +N floating score label near the given world position */
  showFloatingScore(x: number, y: number, points: number): void {
    spawnFloatingText(this, x, y, `+${points}`, '#ff8c00', '22px');
  }

  /** Show a skill activation label at screen center */
  showSkillText(text: string): void {
    spawnFloatingText(
      this,
      this.scale.width / 2,
      this.scale.height * 0.35,
      text,
      '#ff4500',
      '30px'
    );
  }

  shutdown(): void {
    this._eventUnsubs.forEach((u) => u());
    this._eventUnsubs = [];
  }
}
