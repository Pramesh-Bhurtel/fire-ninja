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
      // Dynamic import — keeps MediaPipe out of the initial bundle
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const HandsModule = (await import('@mediapipe/hands')) as any;
      const { Hands } = HandsModule;

      this.hands = new Hands({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`,
      });

      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      // Wire onResults before any send() call so the first frame is handled.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.hands.onResults((results: any) => {
        const landmarks = results.multiHandLandmarks?.[0] ?? null;
        useARStore.getState().setLastLandmarks(landmarks);
        // Mark tracker ready and transition arMode to 'active' on first result.
        if (!useARStore.getState().trackerReady) {
          useARStore.getState().setTrackerReady(true);
          useARStore.getState().setARMode('active');
        }
      });
    } catch (err) {
      console.error('[HandTracker] Failed to initialize:', err);
      throw err;
    }
  }

  /**
   * Attach the camera stream to a video element, wait for it to be playable,
   * then start the MediaPipe inference loop.
   */
  async start(stream: MediaStream): Promise<void> {
    if (!this.hands) await this.init();

    // Create the video element that sits behind the Phaser canvas
    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      object-fit: cover; z-index: -1; transform: scaleX(-1);
    `;
    document.body.appendChild(video);

    // Wait for the video to be ready to play before starting the loop
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        video
          .play()
          .then(() => resolve())
          .catch(reject);
      };
      video.onerror = () => reject(new Error('Video element error'));
    });

    this.videoElement = video;
    this.isRunning = true;
    this.scheduleFrame();
  }

  private scheduleFrame(): void {
    if (!this.isRunning) return;
    this.rafHandle = requestAnimationFrame(async (timestamp) => {
      if (!this.isRunning || !this.videoElement || !this.hands) return;

      // Throttle inference to ~20 FPS (50 ms minimum between frames)
      const elapsed = timestamp - this.lastFrameTime;
      if (this.lastFrameTime > 0 && elapsed < 50) {
        // Not enough time has passed — reschedule without sending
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
    if (this.videoElement) {
      if (this.videoElement.srcObject) {
        const stream = this.videoElement.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        this.videoElement.srcObject = null;
      }
      this.videoElement.remove();
      this.videoElement = null;
    }
    useARStore.getState().setTrackerReady(false);
    useARStore.getState().setARMode('setup');
    useARStore.getState().setLastLandmarks(null);
  }
}
