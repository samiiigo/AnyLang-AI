/**
 * Glitch-free PCM playout scheduler (RTD §6.3).
 * Used for streamed TTS audio deltas from cloud APIs.
 */
export class AudioPlayoutScheduler {
  private audioCtx: AudioContext;
  private nextScheduleTime = 0;

  constructor(sampleRate = 24000) {
    this.audioCtx = new AudioContext({ sampleRate });
  }

  async resume(): Promise<void> {
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }
  }

  scheduleChunk(float32Pcm: Float32Array): void {
    const buffer = this.audioCtx.createBuffer(
      1,
      float32Pcm.length,
      this.audioCtx.sampleRate,
    );
    buffer.getChannelData(0).set(float32Pcm);

    const source = this.audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.audioCtx.destination);

    const now = this.audioCtx.currentTime;
    if (this.nextScheduleTime < now) {
      this.nextScheduleTime = now + 0.05;
    }

    source.start(this.nextScheduleTime);
    this.nextScheduleTime += float32Pcm.length / this.audioCtx.sampleRate;
  }

  close(): void {
    void this.audioCtx.close();
  }
}
