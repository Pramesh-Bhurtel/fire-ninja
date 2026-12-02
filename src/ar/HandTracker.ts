import { useARStore } from '../stores/ARStore';

export class HandTracker {
  private videoElement: HTMLVideoElement | null = null;
  private rafHandle: number | null = null;
  private lastFrameTime = 0;
  private inferenceRateBuffer: number[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private hands: any = null;
  private isRunning = false;

  async init(): Promise<void> {
    try {
      // Dynamic import — keeps TF.js out of initial bundle
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const HandsModule = (await import('@mediapipe/hands')) as any;
      const { Hands } = HandsModule;

      this.hands = new Hands({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });

      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.hands.onResults((results: any) => {
        const landmarks = results.multiHandLandmarks?.[0] ?? null;
        useARStore.getState().setLastLandmarks(landmarks);
        useARStore.getState().setTrackerReady(true);
      });
    } catch (err) {
      console.error('[HandTracker] Failed to initialize:', err);
      throw err;
    }
  }

  async start(videoElement: HTMLVideoElement): Promise<void> {
    if (!this.hands) await this.init();
    this.videoElement = videoElement;
    this.isRunning = true;
    this.scheduleFrame();
  }

  private scheduleFrame(): void {
    if (!this.isRunning) return;
    this.rafHandle = requestAnimationFrame(async (timestamp) => {
      if (!this.isRunning || !this.videoElement || !this.hands) return;

      const elapsed = timestamp - this.lastFrameTime;
      if (this.lastFrameTime > 0 && elapsed > 50) {
        this.lastFrameTime = timestamp;
        this.scheduleFrame();
        return;
      }
      this.lastFrameTime = timestamp;

      try {
        await this.hands.send({ image: this.videoElement });
      } catch {
        // Silently continue on inference errors
      }

      if (elapsed > 0) {
        this.inferenceRateBuffer.push(1000 / elapsed);
        if (this.inferenceRateBuffer.length > 30) this.inferenceRateBuffer.shift();
        const avg =
          this.inferenceRateBuffer.reduce((a, b) => a + b, 0) / this.inferenceRateBuffer.length;
        useARStore.getState().setInferenceRate(Math.round(avg));
      }

      this.scheduleFrame();
    });
  }

  stop(): void {
    this.isRunning = false;
    if (this.rafHandle !== null) {
      cancelAnimationFrame(this.rafHandle);
      this.rafHandle = null;
    }
    if (this.videoElement?.srcObject) {
      const stream = this.videoElement.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      this.videoElement.srcObject = null;
    }
    this.videoElement = null;
    useARStore.getState().setTrackerReady(false);
    useARStore.getState().setLastLandmarks(null);
  }
}
