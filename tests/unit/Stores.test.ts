/**
 * Tests for Zustand stores: GameStore, ARStore, SettingsStore, AudioStore, and
 * additional PlayerStore action coverage.
 *
 * These stores are pure state containers with simple setters — the tests verify
 * each action updates state correctly and defaults are sane.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../../src/stores/GameStore';
import { useARStore } from '../../src/stores/ARStore';
import { useSettingsStore } from '../../src/stores/SettingsStore';
import { useAudioStore } from '../../src/stores/AudioStore';
import { usePlayerStore } from '../../src/stores/PlayerStore';

// ─── GameStore ────────────────────────────────────────────────────────────────

describe('GameStore', () => {
  beforeEach(() => {
    // Reset to initial state
    useGameStore.setState({
      gamePhase: 'booting',
      isTimeFrozen: false,
      autoSlashActive: false,
      currentSceneKey: 'BootScene',
      spawnRate: 1500,
      frameTime: 16.67,
      particleBudget: 30,
    });
  });

  it('initial defaults are correct', () => {
    const s = useGameStore.getState();
    expect(s.gamePhase).toBe('booting');
    expect(s.isTimeFrozen).toBe(false);
    expect(s.autoSlashActive).toBe(false);
    expect(s.currentSceneKey).toBe('BootScene');
    expect(s.spawnRate).toBe(1500);
    expect(s.frameTime).toBeCloseTo(16.67);
    expect(s.particleBudget).toBe(30);
  });

  it('setGamePhase transitions to each valid phase', () => {
    const phases = ['booting', 'menu', 'playing', 'paused', 'gameOver', 'ar'] as const;
    for (const phase of phases) {
      useGameStore.getState().setGamePhase(phase);
      expect(useGameStore.getState().gamePhase).toBe(phase);
    }
  });

  it('setTimeFrozen toggles the flag', () => {
    useGameStore.getState().setTimeFrozen(true);
    expect(useGameStore.getState().isTimeFrozen).toBe(true);
    useGameStore.getState().setTimeFrozen(false);
    expect(useGameStore.getState().isTimeFrozen).toBe(false);
  });

  it('setAutoSlashActive toggles the flag', () => {
    useGameStore.getState().setAutoSlashActive(true);
    expect(useGameStore.getState().autoSlashActive).toBe(true);
    useGameStore.getState().setAutoSlashActive(false);
    expect(useGameStore.getState().autoSlashActive).toBe(false);
  });

  it('setCurrentScene updates the key', () => {
    useGameStore.getState().setCurrentScene('GameScene');
    expect(useGameStore.getState().currentSceneKey).toBe('GameScene');
  });

  it('setSpawnRate updates spawn rate', () => {
    useGameStore.getState().setSpawnRate(800);
    expect(useGameStore.getState().spawnRate).toBe(800);
  });

  it('setFrameTime updates frame time', () => {
    useGameStore.getState().setFrameTime(33.33);
    expect(useGameStore.getState().frameTime).toBeCloseTo(33.33);
  });

  it('setParticleBudget updates budget to 15', () => {
    useGameStore.getState().setParticleBudget(15);
    expect(useGameStore.getState().particleBudget).toBe(15);
  });

  it('setParticleBudget updates budget back to 30', () => {
    useGameStore.getState().setParticleBudget(15);
    useGameStore.getState().setParticleBudget(30);
    expect(useGameStore.getState().particleBudget).toBe(30);
  });
});

// ─── ARStore ─────────────────────────────────────────────────────────────────

describe('ARStore', () => {
  beforeEach(() => {
    useARStore.setState({
      cameraPermission: 'unknown',
      trackerReady: false,
      inferenceRate: 0,
      lastLandmarks: null,
    });
  });

  it('initial defaults are correct', () => {
    const s = useARStore.getState();
    expect(s.cameraPermission).toBe('unknown');
    expect(s.trackerReady).toBe(false);
    expect(s.inferenceRate).toBe(0);
    expect(s.lastLandmarks).toBeNull();
  });

  it('setCameraPermission updates to granted', () => {
    useARStore.getState().setCameraPermission('granted');
    expect(useARStore.getState().cameraPermission).toBe('granted');
  });

  it('setCameraPermission updates to denied', () => {
    useARStore.getState().setCameraPermission('denied');
    expect(useARStore.getState().cameraPermission).toBe('denied');
  });

  it('setTrackerReady marks tracker as ready', () => {
    useARStore.getState().setTrackerReady(true);
    expect(useARStore.getState().trackerReady).toBe(true);
  });

  it('setInferenceRate updates the rate', () => {
    useARStore.getState().setInferenceRate(30);
    expect(useARStore.getState().inferenceRate).toBe(30);
  });

  it('setLastLandmarks stores an array of landmarks', () => {
    const landmarks = [{ x: 0.5, y: 0.5, z: 0.0 }];
    useARStore.getState().setLastLandmarks(landmarks);
    expect(useARStore.getState().lastLandmarks).toEqual(landmarks);
  });

  it('setLastLandmarks accepts null to clear', () => {
    useARStore.getState().setLastLandmarks([{ x: 0.1, y: 0.2, z: 0 }]);
    useARStore.getState().setLastLandmarks(null);
    expect(useARStore.getState().lastLandmarks).toBeNull();
  });
});

// ─── SettingsStore ────────────────────────────────────────────────────────────

describe('SettingsStore', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      masterVolume: 1.0,
      sfxVolume: 1.0,
      musicVolume: 0.8,
      activeCosmetics: [],
    });
  });

  it('initial defaults are correct', () => {
    const s = useSettingsStore.getState();
    expect(s.masterVolume).toBe(1.0);
    expect(s.sfxVolume).toBe(1.0);
    expect(s.musicVolume).toBe(0.8);
    expect(s.activeCosmetics).toEqual([]);
  });

  it('setMasterVolume clamps to [0,1]', () => {
    useSettingsStore.getState().setMasterVolume(0.5);
    expect(useSettingsStore.getState().masterVolume).toBe(0.5);

    useSettingsStore.getState().setMasterVolume(-1);
    expect(useSettingsStore.getState().masterVolume).toBe(0);

    useSettingsStore.getState().setMasterVolume(2);
    expect(useSettingsStore.getState().masterVolume).toBe(1);
  });

  it('setSFXVolume clamps to [0,1]', () => {
    useSettingsStore.getState().setSFXVolume(0.4);
    expect(useSettingsStore.getState().sfxVolume).toBe(0.4);

    useSettingsStore.getState().setSFXVolume(-0.5);
    expect(useSettingsStore.getState().sfxVolume).toBe(0);
  });

  it('setMusicVolume clamps to [0,1]', () => {
    useSettingsStore.getState().setMusicVolume(0.6);
    expect(useSettingsStore.getState().musicVolume).toBe(0.6);

    useSettingsStore.getState().setMusicVolume(1.5);
    expect(useSettingsStore.getState().musicVolume).toBe(1);
  });

  it('setActiveCosmetics replaces the array', () => {
    useSettingsStore.getState().setActiveCosmetics(['fire_trail', 'ice_aura']);
    expect(useSettingsStore.getState().activeCosmetics).toEqual(['fire_trail', 'ice_aura']);

    useSettingsStore.getState().setActiveCosmetics([]);
    expect(useSettingsStore.getState().activeCosmetics).toEqual([]);
  });
});

// ─── AudioStore ───────────────────────────────────────────────────────────────

describe('AudioStore', () => {
  beforeEach(() => {
    useAudioStore.setState({
      audioContextState: 'suspended',
      poolStats: {},
    });
  });

  it('initial defaults are correct', () => {
    const s = useAudioStore.getState();
    expect(s.audioContextState).toBe('suspended');
    expect(s.poolStats).toEqual({});
  });

  it('setAudioContextState updates to running', () => {
    useAudioStore.getState().setAudioContextState('running');
    expect(useAudioStore.getState().audioContextState).toBe('running');
  });

  it('setAudioContextState updates back to suspended', () => {
    useAudioStore.getState().setAudioContextState('running');
    useAudioStore.getState().setAudioContextState('suspended');
    expect(useAudioStore.getState().audioContextState).toBe('suspended');
  });

  it('updatePoolStat creates a new entry', () => {
    useAudioStore.getState().updatePoolStat('boom', { size: 5, nextIndex: 0 });
    expect(useAudioStore.getState().poolStats['boom']).toEqual({ size: 5, nextIndex: 0 });
  });

  it('updatePoolStat updates nextIndex on subsequent calls', () => {
    useAudioStore.getState().updatePoolStat('click', { size: 5, nextIndex: 0 });
    useAudioStore.getState().updatePoolStat('click', { size: 5, nextIndex: 3 });
    expect(useAudioStore.getState().poolStats['click'].nextIndex).toBe(3);
  });

  it('updatePoolStat preserves other sounds when updating one', () => {
    useAudioStore.getState().updatePoolStat('boom', { size: 5, nextIndex: 1 });
    useAudioStore.getState().updatePoolStat('click', { size: 5, nextIndex: 2 });
    expect(useAudioStore.getState().poolStats['boom'].nextIndex).toBe(1);
    expect(useAudioStore.getState().poolStats['click'].nextIndex).toBe(2);
  });
});

// ─── PlayerStore — additional action coverage ─────────────────────────────────

describe('PlayerStore — additional actions', () => {
  beforeEach(() => {
    usePlayerStore.getState().resetRun();
  });

  it('setCombo directly sets combo value', () => {
    usePlayerStore.getState().setCombo(7);
    expect(usePlayerStore.getState().combo).toBe(7);
  });

  it('setHighScore updates the high score', () => {
    usePlayerStore.getState().setHighScore(9999);
    expect(usePlayerStore.getState().highScore).toBe(9999);
  });

  it('setPlayerLevel updates the level', () => {
    usePlayerStore.getState().setPlayerLevel(10);
    expect(usePlayerStore.getState().playerLevel).toBe(10);
  });

  it('setRankIndex updates the rank', () => {
    usePlayerStore.getState().setRankIndex(2);
    expect(usePlayerStore.getState().currentRankIndex).toBe(2);
  });

  it('setShieldActive enables the shield', () => {
    usePlayerStore.getState().setShieldActive(true);
    expect(usePlayerStore.getState().shieldActive).toBe(true);
  });

  it('consumeShield clears shield', () => {
    usePlayerStore.getState().setShieldActive(true);
    usePlayerStore.getState().consumeShield();
    expect(usePlayerStore.getState().shieldActive).toBe(false);
  });

  it('addPower increases power', () => {
    const before = usePlayerStore.getState().power;
    usePlayerStore.getState().addPower(500);
    expect(usePlayerStore.getState().power).toBe(before + 500);
  });

  it('deductPower decreases power (clamped to 0)', () => {
    usePlayerStore.setState({ power: 100 });
    usePlayerStore.getState().deductPower(200);
    expect(usePlayerStore.getState().power).toBe(0);
  });

  it('addSessionScore increments the session score', () => {
    const before = usePlayerStore.getState().sessionScore;
    usePlayerStore.getState().addSessionScore(250);
    expect(usePlayerStore.getState().sessionScore).toBe(before + 250);
  });

  it('addUnlockedCosmetic adds a unique item', () => {
    usePlayerStore.getState().addUnlockedCosmetic('fire_trail');
    expect(usePlayerStore.getState().unlockedCosmetics).toContain('fire_trail');
    // Adding again does not duplicate
    usePlayerStore.getState().addUnlockedCosmetic('fire_trail');
    const count = usePlayerStore
      .getState()
      .unlockedCosmetics.filter((c) => c === 'fire_trail').length;
    expect(count).toBe(1);
  });

  it('incrementNovaCount increases the nova activation count', () => {
    const before = usePlayerStore.getState().novaActivationCount;
    usePlayerStore.getState().incrementNovaCount();
    expect(usePlayerStore.getState().novaActivationCount).toBe(before + 1);
  });

  it('purchaseUpgrade(baseScore) increases base score and deducts power', () => {
    usePlayerStore.setState({ power: 1000 });
    const before = usePlayerStore.getState().baseScore;
    const cost = usePlayerStore.getState().costs.baseScore;
    const result = usePlayerStore.getState().purchaseUpgrade('baseScore');
    expect(result).toBe(true);
    expect(usePlayerStore.getState().baseScore).toBe(before + 1);
    expect(usePlayerStore.getState().power).toBe(1000 - cost);
  });

  it('purchaseUpgrade returns false when insufficient power', () => {
    usePlayerStore.setState({ power: 0 });
    const result = usePlayerStore.getState().purchaseUpgrade('baseScore');
    expect(result).toBe(false);
  });

  it('purchaseUpgrade(bellows) increases bellows multiplier', () => {
    usePlayerStore.setState({ power: 10_000, bellowsMultiplier: 2000 });
    usePlayerStore.getState().purchaseUpgrade('bellows');
    expect(usePlayerStore.getState().bellowsMultiplier).toBe(2500);
  });

  it('purchaseUpgrade(flameShield) activates shield', () => {
    usePlayerStore.setState({ power: 10_000 });
    usePlayerStore.getState().purchaseUpgrade('flameShield');
    expect(usePlayerStore.getState().shieldActive).toBe(true);
  });

  it('purchaseUpgrade(autoSpark) increases autoSparkValue', () => {
    usePlayerStore.setState({ power: 10_000, autoSparkValue: 0 });
    usePlayerStore.getState().purchaseUpgrade('autoSpark');
    expect(usePlayerStore.getState().autoSparkValue).toBe(1);
  });

  it('addPlayerXP below threshold does not level up', () => {
    usePlayerStore.setState({ playerLevel: 1, playerXP: 0 });
    usePlayerStore.getState().addPlayerXP(50);
    expect(usePlayerStore.getState().playerLevel).toBe(1);
    expect(usePlayerStore.getState().playerXP).toBe(50);
  });

  it('addPlayerXP above threshold levels up and carries remainder', () => {
    usePlayerStore.setState({ playerLevel: 1, playerXP: 0 });
    usePlayerStore.getState().addPlayerXP(110); // threshold at level 1 = 100
    expect(usePlayerStore.getState().playerLevel).toBe(2);
    expect(usePlayerStore.getState().playerXP).toBeCloseTo(10);
  });

  it('resetRun preserves highScore if session score exceeds it', () => {
    usePlayerStore.setState({ sessionScore: 500, highScore: 100 });
    usePlayerStore.getState().resetRun();
    expect(usePlayerStore.getState().highScore).toBe(500);
  });

  it('resetRun keeps existing highScore if session score is lower', () => {
    usePlayerStore.setState({ sessionScore: 50, highScore: 300 });
    usePlayerStore.getState().resetRun();
    expect(usePlayerStore.getState().highScore).toBe(300);
  });

  it('updateCost replaces the cost for an upgrade', () => {
    usePlayerStore.getState().updateCost('baseScore', 999);
    expect(usePlayerStore.getState().costs.baseScore).toBe(999);
  });
});
