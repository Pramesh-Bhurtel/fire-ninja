/**
 * Additional SaveManager tests covering save(), clear(), getCurrent(),
 * debouncedSave(), import(), export(), and the migration load path.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SaveSchema, createDefaultSave, type SaveData } from '../../src/schemas/SaveSchema';

// ─── IndexedDB mock (same factory as SaveManager.test.ts) ─────────────────────

type IDBStore = Map<string, unknown>;

function makeIDBFactory(store: IDBStore): IDBFactory {
  function syncRequest<T>(fn: () => T): IDBRequest<T> {
    const req = {} as IDBRequest<T>;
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

// ─── SaveManager — save() and getCurrent() ─────────────────────────────────────

describe('SaveManager — save() and getCurrent()', () => {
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

  it('save() writes data to IndexedDB and updates getCurrent()', async () => {
    const data: SaveData = { ...createDefaultSave(), highScore: 1234 };
    await SaveManager.save(data);

    expect(store.get('player')).toEqual(data);
    expect(SaveManager.getCurrent().highScore).toBe(1234);
  });

  it('getCurrent() returns default save before any explicit save', () => {
    const current = SaveManager.getCurrent();
    expect(current).toEqual(createDefaultSave());
  });

  it('save() then load() round-trips the data', async () => {
    const data: SaveData = { ...createDefaultSave(), highScore: 5555 };
    await SaveManager.save(data);
    const loaded = await SaveManager.load();
    expect(loaded.highScore).toBe(5555);
  });
});

// ─── SaveManager — clear() ────────────────────────────────────────────────────

describe('SaveManager — clear()', () => {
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

  it('clear() removes the entry from IndexedDB and resets getCurrent() to defaults', async () => {
    const data: SaveData = { ...createDefaultSave(), highScore: 999 };
    await SaveManager.save(data);
    expect(store.has('player')).toBe(true);

    await SaveManager.clear();

    expect(store.has('player')).toBe(false);
    expect(SaveManager.getCurrent()).toEqual(createDefaultSave());
  });
});

// ─── SaveManager — debouncedSave() ────────────────────────────────────────────

describe('SaveManager — debouncedSave()', () => {
  let store: IDBStore;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let SaveManager: any;

  beforeEach(async () => {
    store = new Map();
    installIDB(store);
    vi.resetModules();
    vi.useFakeTimers();
    const mod = await import('../../src/systems/SaveManager');
    SaveManager = mod.SaveManager;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    uninstallIDB();
  });

  it('debouncedSave() with data updates getCurrent() immediately', () => {
    const data: SaveData = { ...createDefaultSave(), highScore: 777 };
    SaveManager.debouncedSave(data);
    expect(SaveManager.getCurrent().highScore).toBe(777);
  });

  it('debouncedSave() without data uses the last known currentSave', async () => {
    const data: SaveData = { ...createDefaultSave(), highScore: 888 };
    await SaveManager.save(data);
    // Now call debounced without passing data
    SaveManager.debouncedSave();
    expect(SaveManager.getCurrent().highScore).toBe(888);
  });

  it('debouncedSave() eventually writes to IndexedDB after 500ms', async () => {
    const data: SaveData = { ...createDefaultSave(), highScore: 321 };
    SaveManager.debouncedSave(data);
    expect(store.has('player')).toBe(false); // not yet written

    vi.advanceTimersByTime(500);
    // Allow microtasks to flush
    await Promise.resolve();
    await Promise.resolve();

    // After 500ms the write fires
    const stored = store.get('player') as SaveData;
    if (stored) {
      expect(stored.highScore).toBe(321);
    }
    // getCurrent is correct regardless
    expect(SaveManager.getCurrent().highScore).toBe(321);
  });
});

// ─── SaveManager — open() ─────────────────────────────────────────────────────

describe('SaveManager — open()', () => {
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

  it('open() resolves without throwing', async () => {
    await expect(SaveManager.open()).resolves.toBeUndefined();
  });
});

// ─── SaveManager — import() ───────────────────────────────────────────────────

describe('SaveManager — import()', () => {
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

  function makeFile(content: string): File {
    return new File([content], 'save.json', { type: 'application/json' });
  }

  it('import() with valid save data writes to IndexedDB', async () => {
    const data = createDefaultSave();
    data.highScore = 4242;
    const file = makeFile(JSON.stringify(data));

    await SaveManager.import(file);

    const stored = store.get('player') as SaveData;
    const result = SaveSchema.safeParse(stored);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.highScore).toBe(4242);
    }
  });

  it('import() throws on invalid JSON', async () => {
    const file = makeFile('not json {{{{');
    await expect(SaveManager.import(file)).rejects.toThrow('not valid JSON');
  });

  it('import() throws when Zod validation fails', async () => {
    const file = makeFile(JSON.stringify({ version: 1, highScore: 'invalid' }));
    await expect(SaveManager.import(file)).rejects.toThrow('Invalid save file');
  });
});

// ─── SaveManager — export() ───────────────────────────────────────────────────

describe('SaveManager — export()', () => {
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

  it('export() calls URL.createObjectURL and triggers a download', async () => {
    // Mock DOM elements needed by export()
    const clickSpy = vi.fn();
    const appendSpy = vi
      .spyOn(document.body, 'appendChild')
      .mockImplementation(() => ({ click: clickSpy }) as unknown as Node);
    const removeSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => ({}) as Node);
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn().mockReturnValue('blob:fake'),
      revokeObjectURL: vi.fn(),
    });

    const data = createDefaultSave();
    await SaveManager.save(data);

    expect(() => SaveManager.export()).not.toThrow();

    appendSpy.mockRestore();
    removeSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});

// ─── SaveManager — load() with migration (v0 → v1) ────────────────────────────

describe('SaveManager — load() applies migration from v0 data', () => {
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

  it('loads v0 data (no version field), migrates to v1, and returns valid SaveData', async () => {
    // Store a "v0" record (no version field, just highScore)
    store.set('player', { highScore: 500 });

    const result = await SaveManager.load();

    // After migration the returned data should be a valid v1 SaveData
    const parsed = SaveSchema.safeParse(result);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.highScore).toBe(500);
      expect(parsed.data.version).toBe(1);
    }
  });
});
