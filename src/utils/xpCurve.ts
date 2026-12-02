/**
 * XP needed to reach the next level from `level`.
 * Formula: 100 * 1.5^(level - 1)
 *
 * SPEC CONFLICT (task 46, tasks.md):
 * The original requirement implied level 20 should be reachable within ~4 hours
 * of play. With this exponential formula the cumulative XP to reach level 20 is
 * approximately 1,172,353 — roughly 325 hours at 1 XP/s. The requirement is
 * acknowledged but the formula is preserved intentionally; adjust the base or
 * exponent if shorter progression is desired.
 */
export function getXPNeeded(level: number): number {
  return 100 * Math.pow(1.5, level - 1);
}

/**
 * Given current XP and level, compute the new level after consuming XP.
 * Returns { newLevel, remainingXP }.
 */
export function checkLevelUp(
  currentXP: number,
  currentLevel: number
): { newLevel: number; remainingXP: number } {
  let level = currentLevel;
  let xp = currentXP;

  while (xp >= getXPNeeded(level)) {
    xp -= getXPNeeded(level);
    level++;
  }

  return { newLevel: level, remainingXP: xp };
}
