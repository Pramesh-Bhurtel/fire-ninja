import { SaveSchema, SaveData, createDefaultSave } from '../schemas/SaveSchema';

const DB_NAME = 'fire-ninja-db';
const STORE_NAME = 'save';
const SAVE_KEY = 'player';
const SCHEMA_VERSION = 1;

// ─── Migration functions ──────────────────────────────────────────────────────
type MigrationFn = (old: Record<string, unknown>) => Record<string, unknown>;

const migrations: Record<number, MigrationFn> = {
  // v0 → v1: add runHistory, achievements, unlockedCosmetics, settings, meta
  1: (data) => ({
    ...data,
    runHistory: [],
    achievements: {},
    unlockedCosmetics: [],
    settings: {
      masterVolume: 1.0,
      sfxVolume: 1.0,
      musicVolume: 0.8,
      activeCosmetics: [],
    },
    meta: { totalPlayTimeSeconds: 0 },
  }),
};

function applyMigrations(raw: Record<string, unknown>): Record<string, unknown> {
  let data = { ...raw };
  const fromVersion = typeof data.version === 'number' ? data.version : 0;
  for (let v = fromVersion + 1; v <= SCHEMA_VERSION; v++) {
    if (migrations[v]) {
      data = migrations[v](data);
      data.version = v;
    }
  }
  return data;
}

// ─── IndexedDB helpers ────────────────────────────────────────────────────────
let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });
  return dbPromise;
}

async function idbGet(key: string): Promise<unknown> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(key: string, value: unknown): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// ─── Debounce ─────────────────────────────────────────────────────────────────
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

// ─── SaveManager singleton ────────────────────────────────────────────────────
let currentSave: SaveData = createDefaultSave();

export const SaveManager = {
  /** Opens the IndexedDB and returns a promise. */
  async open(): Promise<void> {
    await openDB();
  },

  /** Loads save data from IndexedDB, applying migrations and validating with Zod. */
  async load(): Promise<SaveData> {
    try {
      const raw = await idbGet(SAVE_KEY);
      if (raw == null) {
        currentSave = createDefaultSave();
        return currentSave;
      }
      const migrated = applyMigrations(raw as Record<string, unknown>);
      const result = SaveSchema.safeParse(migrated);
      if (!result.success) {
        console.error('[SaveManager] Zod validation failed:', result.error.message);
        currentSave = createDefaultSave();
        return currentSave;
      }
      currentSave = result.data;
      return currentSave;
    } catch (err) {
      console.error('[SaveManager] Load failed:', err);
      currentSave = createDefaultSave();
      return currentSave;
    }
  },

  /** Saves data immediately (bypasses debounce). */
  async save(data: SaveData): Promise<void> {
    currentSave = data;
    await idbPut(SAVE_KEY, data);
  },

  /** Debounced save — batches rapid writes within 500 ms. */
  debouncedSave(data?: SaveData): void {
    if (data) currentSave = data;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      SaveManager.save(currentSave).catch((err) =>
        console.error('[SaveManager] Debounced save failed:', err)
      );
    }, 500);
  },

  /** Returns the last loaded/saved data without hitting IndexedDB. */
  getCurrent(): SaveData {
    return currentSave;
  },

  /** Clears all saved data. */
  async clear(): Promise<void> {
    await idbDelete(SAVE_KEY);
    currentSave = createDefaultSave();
  },

  /**
   * One-way migration from legacy localStorage key 'fireNinjaData' to IndexedDB.
   * Called once on app startup. Safe to call if no legacy data exists.
   */
  async migrate_from_localStorage(): Promise<void> {
    try {
      const raw = localStorage.getItem('fireNinjaData');
      if (!raw) return; // No legacy data — nothing to migrate

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        console.warn('[SaveManager] Legacy localStorage data is not valid JSON — discarding');
        localStorage.removeItem('fireNinjaData');
        return;
      }

      // Map legacy fields to SaveSchema v1 structure
      const migrated: Record<string, unknown> = {
        version: 1,
        highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
        runHistory: [],
        achievements: {},
        unlockedCosmetics: [],
        settings: {
          masterVolume: 1.0,
          sfxVolume: 1.0,
          musicVolume: 0.8,
          activeCosmetics: [],
        },
        meta: {
          totalPlayTimeSeconds: 0,
        },
      };

      const result = SaveSchema.safeParse(migrated);
      if (!result.success) {
        console.warn('[SaveManager] Migrated legacy data failed Zod validation — discarding');
        localStorage.removeItem('fireNinjaData');
        return;
      }

      // Write to IndexedDB (only if no existing save)
      const existing = await idbGet(SAVE_KEY);
      if (existing == null) {
        await idbPut(SAVE_KEY, result.data);
        currentSave = result.data;
        console.info('[SaveManager] Legacy localStorage data migrated to IndexedDB');
      }

      // Remove the legacy key on success
      localStorage.removeItem('fireNinjaData');
    } catch (err) {
      console.error('[SaveManager] localStorage migration failed:', err);
    }
  },

  /** Exports current save as a JSON file download. */
  export(): void {
    const json = JSON.stringify(currentSave, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fire-ninja-save.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /** Imports a save file, validates it, and writes to IndexedDB. */
  async import(file: File): Promise<void> {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Invalid save file: not valid JSON');
    }
    const result = SaveSchema.safeParse(parsed);
    if (!result.success) {
      throw new Error(`Invalid save file: ${result.error.message}`);
    }
    await SaveManager.save(result.data);
  },
};
