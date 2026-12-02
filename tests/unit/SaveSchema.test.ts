import { describe, it, expect } from 'vitest';
import { SaveSchema, createDefaultSave } from '../../src/schemas/SaveSchema';

describe('SaveSchema', () => {
  describe('valid data', () => {
    it('parses a fully-specified valid save object', () => {
      const input = {
        version: 1,
        highScore: 500,
        runHistory: [
          {
            score: 100,
            levelReached: 3,
            rankIndex: 1,
            date: '2024-01-01T00:00:00.000Z',
          },
        ],
        achievements: { first_blood: true },
        unlockedCosmetics: ['fire_trail'],
        settings: {
          masterVolume: 0.9,
          sfxVolume: 0.8,
          musicVolume: 0.7,
          activeCosmetics: ['fire_trail'],
        },
        meta: {
          totalPlayTimeSeconds: 120,
          lastPlayed: '2024-01-01T00:00:00.000Z',
        },
      };

      const result = SaveSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.highScore).toBe(500);
        expect(result.data.runHistory).toHaveLength(1);
        expect(result.data.achievements).toEqual({ first_blood: true });
        expect(result.data.unlockedCosmetics).toEqual(['fire_trail']);
        expect(result.data.settings.masterVolume).toBe(0.9);
        expect(result.data.meta.totalPlayTimeSeconds).toBe(120);
      }
    });

    it('parses with only required field (version)', () => {
      const result = SaveSchema.safeParse({ version: 1 });
      expect(result.success).toBe(true);
    });
  });

  describe('defaults for missing optional fields', () => {
    it('provides default highScore of 0 when omitted', () => {
      const result = SaveSchema.safeParse({ version: 1 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.highScore).toBe(0);
      }
    });

    it('provides default empty runHistory when omitted', () => {
      const result = SaveSchema.safeParse({ version: 1 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.runHistory).toEqual([]);
      }
    });

    it('provides default empty achievements when omitted', () => {
      const result = SaveSchema.safeParse({ version: 1 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.achievements).toEqual({});
      }
    });

    it('provides default empty unlockedCosmetics when omitted', () => {
      const result = SaveSchema.safeParse({ version: 1 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.unlockedCosmetics).toEqual([]);
      }
    });

    it('provides default settings when omitted', () => {
      const result = SaveSchema.safeParse({ version: 1 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.settings.masterVolume).toBe(1.0);
        expect(result.data.settings.sfxVolume).toBe(1.0);
        expect(result.data.settings.musicVolume).toBe(0.8);
        expect(result.data.settings.activeCosmetics).toEqual([]);
      }
    });

    it('provides default meta when omitted', () => {
      const result = SaveSchema.safeParse({ version: 1 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.meta.totalPlayTimeSeconds).toBe(0);
        expect(result.data.meta.lastPlayed).toBeUndefined();
      }
    });

    it('createDefaultSave returns a valid SaveData object', () => {
      const defaults = createDefaultSave();
      const result = SaveSchema.safeParse(defaults);
      expect(result.success).toBe(true);
    });
  });

  describe('version mismatch rejection', () => {
    it('rejects version 0', () => {
      const result = SaveSchema.safeParse({ version: 0 });
      expect(result.success).toBe(false);
    });

    it('rejects version 2', () => {
      const result = SaveSchema.safeParse({ version: 2 });
      expect(result.success).toBe(false);
    });

    it('rejects string version', () => {
      const result = SaveSchema.safeParse({ version: '1' });
      expect(result.success).toBe(false);
    });

    it('rejects missing version', () => {
      const result = SaveSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('wrong type rejection', () => {
    it('rejects highScore as a string', () => {
      const result = SaveSchema.safeParse({ version: 1, highScore: 'abc' });
      expect(result.success).toBe(false);
    });

    it('rejects negative highScore', () => {
      const result = SaveSchema.safeParse({ version: 1, highScore: -1 });
      expect(result.success).toBe(false);
    });

    it('rejects masterVolume above 1', () => {
      const result = SaveSchema.safeParse({
        version: 1,
        settings: { masterVolume: 2.0, sfxVolume: 1.0, musicVolume: 0.8, activeCosmetics: [] },
      });
      expect(result.success).toBe(false);
    });

    it('rejects masterVolume below 0', () => {
      const result = SaveSchema.safeParse({
        version: 1,
        settings: { masterVolume: -0.1, sfxVolume: 1.0, musicVolume: 0.8, activeCosmetics: [] },
      });
      expect(result.success).toBe(false);
    });

    it('rejects runHistory entry with invalid rankIndex', () => {
      const result = SaveSchema.safeParse({
        version: 1,
        runHistory: [
          {
            score: 100,
            levelReached: 1,
            rankIndex: 5, // max is 4
            date: '2024-01-01T00:00:00.000Z',
          },
        ],
      });
      expect(result.success).toBe(false);
    });

    it('rejects runHistory entry with negative score', () => {
      const result = SaveSchema.safeParse({
        version: 1,
        runHistory: [
          {
            score: -10,
            levelReached: 1,
            rankIndex: 0,
            date: '2024-01-01T00:00:00.000Z',
          },
        ],
      });
      expect(result.success).toBe(false);
    });

    it('rejects runHistory entry with invalid date format', () => {
      const result = SaveSchema.safeParse({
        version: 1,
        runHistory: [
          {
            score: 100,
            levelReached: 1,
            rankIndex: 0,
            date: 'not-a-date',
          },
        ],
      });
      expect(result.success).toBe(false);
    });

    it('rejects runHistory exceeding 10 entries', () => {
      const entry = {
        score: 10,
        levelReached: 1,
        rankIndex: 0,
        date: '2024-01-01T00:00:00.000Z',
      };
      const result = SaveSchema.safeParse({
        version: 1,
        runHistory: Array(11).fill(entry),
      });
      expect(result.success).toBe(false);
    });

    it('rejects meta.totalPlayTimeSeconds as negative', () => {
      const result = SaveSchema.safeParse({
        version: 1,
        meta: { totalPlayTimeSeconds: -5 },
      });
      expect(result.success).toBe(false);
    });
  });
});
