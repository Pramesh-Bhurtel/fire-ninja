import { z } from 'zod';

export const RunSummarySchema = z.object({
  score: z.number().nonnegative(),
  levelReached: z.number().int().min(1),
  rankIndex: z.number().int().min(0).max(4),
  date: z.string().datetime(),
});

export const SettingsSchema = z.object({
  masterVolume: z.number().min(0).max(1).default(1.0),
  sfxVolume: z.number().min(0).max(1).default(1.0),
  musicVolume: z.number().min(0).max(1).default(0.8),
  activeCosmetics: z.array(z.string()).default([]),
});

export const SaveSchema = z.object({
  version: z.literal(1),
  highScore: z.number().nonnegative().default(0),
  runHistory: z.array(RunSummarySchema).max(10).default([]),
  achievements: z.record(z.string(), z.boolean()).default({}),
  unlockedCosmetics: z.array(z.string()).default([]),
  settings: SettingsSchema.default({
    masterVolume: 1.0,
    sfxVolume: 1.0,
    musicVolume: 0.8,
    activeCosmetics: [],
  }),
  meta: z
    .object({
      lastPlayed: z.string().datetime().optional(),
      totalPlayTimeSeconds: z.number().nonnegative().default(0),
    })
    .default({ totalPlayTimeSeconds: 0 }),
});

// Inferred TypeScript types
export type SaveData = z.infer<typeof SaveSchema>;
export type SettingsData = z.infer<typeof SettingsSchema>;
export type RunSummary = z.infer<typeof RunSummarySchema>;

// Default save data factory
export const createDefaultSave = (): SaveData => SaveSchema.parse({ version: 1 });
