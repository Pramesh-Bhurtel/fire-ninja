import { create } from 'zustand';

export type CameraPermission = 'unknown' | 'granted' | 'denied';

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export type HandLandmarks = HandLandmark[];

interface ARState {
  cameraPermission: CameraPermission;
  trackerReady: boolean;
  inferenceRate: number;
  lastLandmarks: HandLandmarks | null;
  // Actions
  setCameraPermission: (perm: CameraPermission) => void;
  setTrackerReady: (ready: boolean) => void;
  setInferenceRate: (fps: number) => void;
  setLastLandmarks: (landmarks: HandLandmarks | null) => void;
}

export const useARStore = create<ARState>((set) => ({
  cameraPermission: 'unknown',
  trackerReady: false,
  inferenceRate: 0,
  lastLandmarks: null,
  setCameraPermission: (perm) => set({ cameraPermission: perm }),
  setTrackerReady: (ready) => set({ trackerReady: ready }),
  setInferenceRate: (fps) => set({ inferenceRate: fps }),
  setLastLandmarks: (landmarks) => set({ lastLandmarks: landmarks }),
}));
