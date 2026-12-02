import { useState, useEffect } from 'react';
import Phaser from 'phaser';
import { GameContainer } from './ui/GameContainer';
import { BootScreen } from './ui/screens/BootScreen';
import { MainMenu } from './ui/screens/MainMenu';
import { GameHUD } from './ui/screens/GameHUD';
import { PauseShop } from './ui/screens/PauseShop';
import { GameOver } from './ui/screens/GameOver';
import { Settings } from './ui/screens/Settings';
import { Achievements } from './ui/screens/Achievements';
import { Leaderboard } from './ui/screens/Leaderboard';
import { LevelUpModal } from './ui/screens/LevelUpModal';
import { RankUpCelebration } from './ui/screens/RankUpCelebration';
import { SkillUnlockNotification } from './ui/screens/SkillUnlockNotification';
import { MemeSoundboard } from './ui/screens/MemeSoundboard';
import { PWAInstallPrompt } from './ui/screens/PWAInstallPrompt';
import { ARModeSetup } from './ui/screens/ARModeSetup';
import { ARModeHUD } from './ui/screens/ARModeHUD';
import { useGameStore } from './stores/GameStore';
import { useARStore } from './stores/ARStore';
import { GameEvents } from './stores/PlayerStore';
import type { ARModeScene } from './scenes/ARModeScene';

export default function App() {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const currentSceneKey = useGameStore((s) => s.currentSceneKey);
  const arCameraPermission = useARStore((s) => s.cameraPermission);

  const [levelUpData, setLevelUpData] = useState<{ level: number } | null>(null);
  const [rankUpData, setRankUpData] = useState<{ rankName: string } | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showSoundboard, setShowSoundboard] = useState(false);

  useEffect(() => {
    const unsubLevel = GameEvents.on('levelUp', (d) => setLevelUpData(d as { level: number }));
    const unsubRank = GameEvents.on('rankUp', (d) => setRankUpData(d as { rankName: string }));
    const unsubAch = GameEvents.on('achievementUnlocked', (d) => {
      const { displayName, icon } = d as {
        displayName: string;
        icon: string;
        id: string;
        unlockId?: string;
      };
      setNotification(`${icon} Achievement unlocked: ${displayName}!`);
    });
    return () => {
      unsubLevel();
      unsubRank();
      unsubAch();
    };
  }, []);

  function startScene(key: string) {
    // Access the Phaser game via a global ref set by GameContainer
    const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
    game?.scene.start(key);
  }

  return (
    <>
      {/* Phaser canvas always renders in background */}
      <GameContainer />

      {/* Boot splash — shown until BootScene transitions to MainMenuScene */}
      {gamePhase === 'booting' && <BootScreen />}
      {/* Main menu */}
      {gamePhase === 'menu' &&
        !showSettings &&
        currentSceneKey !== 'AchievementsScene' &&
        currentSceneKey !== 'LeaderboardScene' && (
          <MainMenu
            onPlay={() => startScene('GameScene')}
            onAR={() => startScene('ARModeScene')}
            onSettings={() => {
              setShowSettings(true);
              useGameStore.getState().setCurrentScene('SettingsScene');
            }}
            onAchievements={() => startScene('AchievementsScene')}
            onLeaderboard={() => {
              useGameStore.getState().setCurrentScene('LeaderboardScene');
            }}
            onSoundboard={() => setShowSoundboard(true)}
          />
        )}
      {/* In-game HUD — only during regular (non-AR) gameplay */}
      {currentSceneKey !== 'ARModeScene' && <GameHUD />}

      {/* Pause/Shop panel */}
      {gamePhase === 'paused' && (
        <PauseShop
          onResume={() => {
            const game = (
              window as unknown as {
                __phaserGame?: {
                  scene: { resume: (k: string) => void; stop: (k: string) => void };
                };
              }
            ).__phaserGame;
            game?.scene.resume('GameScene');
            game?.scene.stop('PauseScene');
            useGameStore.getState().setGamePhase('playing');
          }}
        />
      )}

      {/* Game Over screen */}
      {gamePhase === 'gameOver' && (
        <GameOver
          onRestart={() => {
            const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
            game?.scene.start('GameScene');
            useGameStore.getState().setGamePhase('playing');
          }}
          onMainMenu={() => {
            const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
            game?.scene.start('MainMenuScene');
            useGameStore.getState().setGamePhase('menu');
          }}
        />
      )}

      {/* Settings screen (driven by scene key OR React flag) */}
      {(showSettings || currentSceneKey === 'SettingsScene') && (
        <Settings
          onBack={() => {
            setShowSettings(false);
            startScene('MainMenuScene');
            useGameStore.getState().setCurrentScene('MainMenuScene');
            useGameStore.getState().setGamePhase('menu');
          }}
        />
      )}

      {/* Achievements screen (driven by scene key) */}
      {currentSceneKey === 'AchievementsScene' && (
        <Achievements
          onBack={() => {
            startScene('MainMenuScene');
            useGameStore.getState().setCurrentScene('MainMenuScene');
            useGameStore.getState().setGamePhase('menu');
          }}
        />
      )}

      {/* Leaderboard screen */}
      {currentSceneKey === 'LeaderboardScene' && (
        <Leaderboard
          onBack={() => {
            useGameStore.getState().setCurrentScene('MainMenuScene');
            useGameStore.getState().setGamePhase('menu');
          }}
        />
      )}

      {/* Modal / notification overlays */}
      {levelUpData && (
        <LevelUpModal level={levelUpData.level} onDismiss={() => setLevelUpData(null)} />
      )}
      {rankUpData && (
        <RankUpCelebration rankName={rankUpData.rankName} onDismiss={() => setRankUpData(null)} />
      )}
      {notification && (
        <SkillUnlockNotification message={notification} onDismiss={() => setNotification(null)} />
      )}

      {/* Meme soundboard — available from menu */}
      {showSoundboard && <MemeSoundboard onClose={() => setShowSoundboard(false)} />}

      {/* AR mode overlays — shown while the AR scene is active (setup phase) or running */}
      {(gamePhase === 'ar' || currentSceneKey === 'ARModeScene') && (
        <>
          <ARModeSetup
            permission={arCameraPermission}
            onStart={() => {
              const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
              const scene = game?.scene.getScene('ARModeScene') as ARModeScene | undefined;
              scene?.initCamera();
            }}
            onReturn={() => {
              const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
              const scene = game?.scene.getScene('ARModeScene') as ARModeScene | undefined;
              scene?.shutdown();
              startScene('MainMenuScene');
              useGameStore.getState().setGamePhase('menu');
            }}
          />
          <ARModeHUD
            onExit={() => {
              const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
              const scene = game?.scene.getScene('ARModeScene') as ARModeScene | undefined;
              scene?.shutdown();
              startScene('MainMenuScene');
              useGameStore.getState().setGamePhase('menu');
            }}
          />
        </>
      )}

      {/* PWA install prompt */}
      <PWAInstallPrompt />
    </>
  );
}
