import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { SaveSchema, createDefaultSave, type SaveData } from '../../src/schemas/SaveSchema';

// ─── IndexedDB mock factory ───────────────────────────────────────────────────
// jsdom does not include IndexedDB. We build a lazy stub where the openRequest
// callback is deferred until after the caller attaches its onsuccess handler.
// This avoids a race where queueMicrotask fires before SaveManager sets onsuccess.

type IDBStore = Map<string, unknown>;

function makeIDBFactory(store: IDBStore): IDBFactory {
  function syncRequest<T>(fn: () => T): IDBRequest<T> {
    const req = {} as IDBRequest<T>;
    // Schedule callback so it fires after the synchronous assignment of onsuccess/onerror
    // in the SaveManager Promise executor, but before the next await resolves.
    Promise.resolve().then(() => {
      try {
        req.result = fn();
        req.onsuccess?.({ target: req } as unknown as Event);
      } catch (err) {
        (req as unknown as { error: unknown }).error = err;
        req.onerror?.({ target: req } as unknown as Event);
      }
    });
    return req;
  }

  const objectStore = {
    get: (key: string) => syncRequest(() => store.get(key)),
    put: (value: unknown, key: string) =>
      syncRequest<void>(() => {
        store.set(key, value);
      }),
    delete: (key: string) =>
      syncRequest<void>(() => {
        store.delete(key);
      }),
  };

  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: vi.fn(),
    transaction: () => ({ objectStore: () => objectStore }),
  } as unknown as IDBDatabase;

  // The IDBFactory.open() call is lazy — we create the openRequest at call-time
  // and defer its onsuccess callback so SaveManager can attach its handler first.
  return {
    open: () => {
      const openRequest = {} as IDBOpenDBRequest;
      Promise.resolve().then(() => {
        (openRequest as unknown as { result: IDBDatabase }).result = db;
        openRequest.onsuccess?.({ target: openRequest } as unknown as Event);
      });
      return openRequest;
    },
  } as unknown as IDBFactory;
}

// ─── Arbitrary generators for SaveData ───────────────────────────────────────

// Use integer milliseconds in a valid range to avoid fc.date() generating
// out-of-range timestamps that cause toISOString() to throw.
const arbIsoDate = fc
  .integer({ min: new Date('2020-01-01').getTime(), max: new Date('2030-12-31').getTime() })
  .map((ms) => new Date(ms).toISOString());

const arbRunSummary = fc.record({
  score: fc.nat({ max: 999_999 }),
  levelReached: fc.integer({ min: 1, max: 100 }),
  rankIndex: fc.integer({ min: 0, max: 4 }),
  date: arbIsoDate,
});

const arbSettings = fc.record({
  masterVolume: fc.float({ min: 0, max: 1, noNaN: true }),
  sfxVolume: fc.float({ min: 0, max: 1, noNaN: true }),
  musicVolume: fc.float({ min: 0, max: 1, noNaN: true }),
  activeCosmetics: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 }),
});

const arbSaveData: fc.Arbitrary<SaveData> = fc
  .record({
    version: fc.constant(1 as const),
    highScore: fc.nat({ max: 999_999 }),
    runHistory: fc.array(arbRunSummary, { maxLength: 10 }),
    achievements: fc.dictionary(fc.string({ minLength: 1, maxLength: 20 }), fc.boolean(), {
      maxKeys: 10,
    }),
    unlockedCosmetics: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 10 }),
    settings: arbSettings,
    meta: fc.record({
      totalPlayTimeSeconds: fc.nat({ max: 999_999 }),
      lastPlayed: fc.option(arbIsoDate, { nil: undefined }),
    }),
  })
  .map((raw) => SaveSchema.parse(raw));

// ─── Property 1: Save round-trip preserves data ───────────────────────────────
/**
 * Validates: Requirements 15.3
 */
describe('Property 1: Save round-trip preserves data', () => {
  it('SaveSchema.parse(JSON.parse(JSON.stringify(data))) deeply equals the original', () => {
    fc.assert(
      fc.property(arbSaveData, (data) => {
        const roundTripped = SaveSchema.parse(JSON.parse(JSON.stringify(data)));
        expect(roundTripped).toEqual(data);
      }),
      { numRuns: 100 }
    );
  });
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function installIDB(store: IDBStore) {
  Object.defineProperty(globalThis, 'indexedDB', {
    value: makeIDBFactory(store),
    writable: true,
    configurable: true,
  });
}

function uninstallIDB() {
  Object.defineProperty(globalThis, 'indexedDB', {
    value: undefined,
    writable: true,
    configurable: true,
  });
}

// ─── Unit tests for SaveManager — migrate_from_localStorage ──────────────────
// vi.resetModules() gives each test a fresh SaveManager with dbPromise = null,
// ensuring the new IDB mock is picked up on first use.

describe('SaveManager — migrate_from_localStorage', () => {
  let store: IDBStore;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let SaveManager: any;

  beforeEach(async () => {
    store = new Map();
    installIDB(store);
    vi.resetModules();
    const mod = await import('../../src/systems/SaveManager');
    SaveManager = mod.SaveManager;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    uninstallIDB();
  });

  it('writes migrated data to IndexedDB and removes the localStorage key', async () => {
    const legacy = { highScore: 999 };
    const lsData: Record<string, string> = { fireNinjaData: JSON.stringify(legacy) };

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((k: string) => lsData[k] ?? null);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((k: string) => {
      delete lsData[k];
    });

    await SaveManager.migrate_from_localStorage();

    expect(lsData['fireNinjaData']).toBeUndefined();
    expect(store.has('player')).toBe(true);

    const saved = store.get('player') as SaveData;
    const result = SaveSchema.safeParse(saved);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.highScore).toBe(999);
    }
  });

  it('does nothing when no legacy localStorage key exists', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(null);
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');

    await SaveManager.migrate_from_localStorage();

    expect(store.has('player')).toBe(false);
    expect(removeItemSpy).not.toHaveBeenCalled();
  });

  it('discards invalid JSON in localStorage and removes the key', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('not valid json{{{');
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    await SaveManager.migrate_from_localStorage();

    expect(removeItemSpy).toHaveBeenCalledWith('fireNinjaData');
    expect(store.has('player')).toBe(false);
  });

  it('does not overwrite an existing IndexedDB save', async () => {
    const existingSave = createDefaultSave();
    existingSave.highScore = 777;
    store.set('player', existingSave);

    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(JSON.stringify({ highScore: 1 }));
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');

    await SaveManager.migrate_from_localStorage();

    const stored = store.get('player') as SaveData;
    expect(stored.highScore).toBe(777);
    expect(removeItemSpy).toHaveBeenCalledWith('fireNinjaData');
  });
});

// ─── Unit tests for SaveManager — load with Zod rejection ────────────────────

describe('SaveManager — load with Zod rejection', () => {
  let store: IDBStore;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let SaveManager: any;

  beforeEach(async () => {
    store = new Map();
    installIDB(store);
    vi.resetModules();
    const mod = await import('../../src/systems/SaveManager');
    SaveManager = mod.SaveManager;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    uninstallIDB();
  });

  it('returns default save and logs error when stored data fails Zod validation', async () => {
    store.set('player', { version: 1, highScore: 'not-a-number' });

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const result = await SaveManager.load();

    expect(result).toEqual(createDefaultSave());
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('[SaveManager]'),
      expect.anything()
    );
  });

  it('returns default save when no data is stored', async () => {
    const result = await SaveManager.load();
    expect(result).toEqual(createDefaultSave());
  });
});
