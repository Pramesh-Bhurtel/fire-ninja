// Thin wrapper — SaveManager is a singleton module, not a Zustand store.
// This hook provides a stable reference to SaveManager methods for use in React components.
import { useCallback } from 'react';
import { SaveManager } from '../systems/SaveManager';

export function useSaveManager() {
  const save = useCallback(() => SaveManager.debouncedSave(), []);
  const exportSave = useCallback(() => SaveManager.export(), []);
  const importSave = useCallback((file: File) => SaveManager.import(file), []);
  return { save, exportSave, importSave };
}
