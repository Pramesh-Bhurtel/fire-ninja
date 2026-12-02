import { PlayerState, GameEvents } from '../stores/PlayerStore';
import { SaveManager } from './SaveManager';
import { AudioManager } from '../audio/AudioManager';

export interface Achievement {
  id: string;
  displayName: string;
  description: string;
  condition: (state: PlayerState) => boolean;
  unlockId?: string;
  icon: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-blood',
    displayName: 'First Strike',
    description: 'Score your first hit',
    icon: '🩸',
    condition: (s) => s.sessionScore > 0,
  },
  {
    id: 'combo-5',
    displayName: 'On Fire',
    description: 'Reach combo ×5',
    icon: '🔥',
    condition: (s) => s.combo >= 5,
  },
  {
    id: 'combo-15',
    displayName: 'FIRE ULTIMATE',
    description: 'Trigger the auto-nova combo',
    icon: '💥',
    condition: (s) => s.novaActivationCount >= 1,
  },
  {
    id: 'rank-ember',
    displayName: 'Ember',
    description: 'Reach Ember rank',
    icon: '🌟',
    condition: (s) => s.currentRankIndex >= 1,
  },
  {
    id: 'rank-blaze',
    displayName: 'Blaze',
    description: 'Reach Blaze rank',
    icon: '⭐',
    condition: (s) => s.currentRankIndex >= 2,
    unlockId: 'alt-trail',
  },
  {
    id: 'rank-inferno',
    displayName: 'Inferno',
    description: 'Reach Inferno rank',
    icon: '🌠',
    condition: (s) => s.currentRankIndex >= 3,
    unlockId: 'alt-fireball',
  },
  {
    id: 'rank-maka',
    displayName: 'Ultimate Fire Master',
    description: 'Reach Maka Bosada Aag',
    icon: '👑',
    condition: (s) => s.currentRankIndex >= 4,
    unlockId: 'alt-rankup',
  },
  {
    id: 'level-10',
    displayName: 'Apprentice Ninja',
    description: 'Reach level 10',
    icon: '🎯',
    condition: (s) => s.playerLevel >= 10,
  },
  {
    id: 'level-20',
    displayName: 'Master Ninja',
    description: 'Reach level 20',
    icon: '🥷',
    condition: (s) => s.playerLevel >= 20,
  },
  {
    id: 'high-score-10k',
    displayName: 'Scorcher',
    description: 'High score ≥ 10,000',
    icon: '🏆',
    condition: (s) => s.highScore >= 10000,
  },
  {
    id: 'nova-10',
    displayName: 'Novamaster',
    description: 'Activate Fire Nova 10 times in one run',
    icon: '🌪️',
    condition: (s) => s.novaActivationCount >= 10,
  },
  {
    id: 'no-bomb-500',
    displayName: 'Ghost',
    description: 'Reach score 500 without hitting a bomb',
    icon: '👻',
    condition: (s) => s.sessionScore >= 500 && !s.shieldActive, // approximation — real condition needs bomb-hit tracking
  },
];

export const AchievementSystem = {
  /**
   * Evaluate all incomplete achievements against the current player state.
   * Fires side effects (notification, sound, cosmetic unlock) for newly completed ones.
   */
  evaluate(playerState: PlayerState): void {
    const save = SaveManager.getCurrent();
    let updated = false;

    for (const achievement of ACHIEVEMENTS) {
      if (save.achievements[achievement.id]) continue; // already completed

      if (achievement.condition(playerState)) {
        save.achievements[achievement.id] = true;
        updated = true;

        // Notify
        GameEvents.emit('achievementUnlocked', {
          id: achievement.id,
          displayName: achievement.displayName,
          icon: achievement.icon,
          unlockId: achievement.unlockId,
        });

        // Play sound
        AudioManager.playSound('click3');

        // Cosmetic unlock
        if (achievement.unlockId) {
          if (!playerState.unlockedCosmetics.includes(achievement.unlockId)) {
            playerState.addUnlockedCosmetic(achievement.unlockId);
          }
        }
      }
    }

    if (updated) {
      SaveManager.debouncedSave({ ...save });
    }
  },
};
