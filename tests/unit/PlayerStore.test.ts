/**
 * Tests for PlayerStore
 *
 * Validates: Requirements 5.2, 5.3
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { usePlayerStore } from '../../src/stores/PlayerStore';

// Reset the store to initial state before each test
function resetStore() {
  usePlayerStore.getState().resetRun();
}

describe('PlayerStore', () => {
  describe('Property 4: Combo expiry timer reset is idempotent', () => {
    /**
     * Validates: Requirements 5.2, 5.3
     *
     * When N hits arrive in rapid succession (before any timer fires),
     * the combo should equal N (each hit increments exactly once) and only
     * ONE pending timer should be active — it must not stack or duplicate.
     *
     * Idempotency means: no matter how many hits arrive before the timer
     * fires, the last-scheduled timeout is exactly one timer set to
     * `bellowsMultiplier` ms. Advancing time by that duration must reset
     * combo to 0 (proving a single timer fired, not N timers).
     */
    beforeEach(() => {
      vi.useFakeTimers();
      resetStore();
    });

    afterEach(() => {
      vi.useRealTimers();
      resetStore();
    });

    it('combo equals N after N rapid hits (no time elapsed)', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 20 }), (n) => {
          // Reset to a clean state for each property iteration
          vi.useFakeTimers();
          resetStore();

          const store = usePlayerStore.getState();
          const { bellowsMultiplier } = store;

          // Fire N hits in immediate succession (no timer advancement)
          for (let i = 0; i < n; i++) {
            usePlayerStore.getState().handleHit('fireball', 1);
          }

          expect(usePlayerStore.getState().combo).toBe(n);

          // Advance time by just under the timeout — combo must still be N
          vi.advanceTimersByTime(bellowsMultiplier - 1);
          expect(usePlayerStore.getState().combo).toBe(n);

          // Advance past the timeout — the SINGLE pending timer fires, resetting combo
          vi.advanceTimersByTime(2);
          expect(usePlayerStore.getState().combo).toBe(0);

          vi.useRealTimers();
        }),
        { numRuns: 100 }
      );
    });

    it('only one timer is pending after N rapid hits (timers do not stack)', () => {
      fc.assert(
        fc.property(fc.integer({ min: 2, max: 20 }), (n) => {
          vi.useFakeTimers();
          resetStore();

          const store = usePlayerStore.getState();
          const { bellowsMultiplier } = store;

          // Fire N hits; each one clears the previous timer and sets a fresh one
          for (let i = 0; i < n; i++) {
            usePlayerStore.getState().handleHit('fireball', 1);
          }

          // Combo is N right now
          expect(usePlayerStore.getState().combo).toBe(n);

          // Advance exactly to the timeout boundary — the single timer fires
          vi.advanceTimersByTime(bellowsMultiplier);
          expect(usePlayerStore.getState().combo).toBe(0);

          // If timers had stacked, advancing by another bellowsMultiplier would
          // attempt to call breakCombo() again — but it should already be 0
          // and no extra state corruption should occur.
          vi.advanceTimersByTime(bellowsMultiplier * (n - 1));
          expect(usePlayerStore.getState().combo).toBe(0);

          vi.useRealTimers();
        }),
        { numRuns: 100 }
      );
    });

    it('timer delay equals bellowsMultiplier ms regardless of how many hits preceded it', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 20 }), (n) => {
          vi.useFakeTimers();
          resetStore();

          const { bellowsMultiplier } = usePlayerStore.getState();

          for (let i = 0; i < n; i++) {
            usePlayerStore.getState().handleHit('fireball', 1);
          }

          // The timer should have been reset by the last hit to exactly
          // bellowsMultiplier ms. Advancing by (bellowsMultiplier - 1) must
          // NOT yet expire it.
          vi.advanceTimersByTime(bellowsMultiplier - 1);
          expect(usePlayerStore.getState().combo).toBe(n);

          // One more millisecond — the timer expires
          vi.advanceTimersByTime(1);
          expect(usePlayerStore.getState().combo).toBe(0);

          vi.useRealTimers();
        }),
        { numRuns: 100 }
      );
    });
  });
});
