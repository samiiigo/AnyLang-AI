import { accumulateChunkStats } from '@/lib/audio/chunkStats';
import { AudioPlayoutScheduler } from '@/lib/audio/AudioPlayoutScheduler';
import { int16ToFloat32 } from '@/lib/audio/pcm';
import { TabAudioCapture } from '@/lib/audio/TabAudioCapture';
import { GeminiLiveClient } from '@/lib/pipeline/providers/s2st';
import type { OffscreenEvent } from '@/lib/messaging/types';
import type { GeminiThinkingLevel } from '@/lib/pipeline/providers/s2st/gemini-live';

export interface GeminiSessionConfig {
  streamId: string;
  apiKey: string;
  sourceLanguage: string;
  targetLanguage: string;
  vadEnabled: boolean;
  voice: string;
  thinkingLevel: GeminiThinkingLevel;
  audioOutput: boolean;
}

export class GeminiCaptureSession {
  private capture = new TabAudioCapture();
  private gemini: GeminiLiveClient | null = null;
  private playout: AudioPlayoutScheduler | null = null;
  private bytesSent = 0;
  private chunksSent = 0;
  private lastSource = '';
  private lastTranslation = '';

  constructor(private emit: (event: OffscreenEvent) => void) {}

  async start(config: GeminiSessionConfig): Promise<void> {
    this.stop();

    this.playout = new AudioPlayoutScheduler(24000);
    await this.playout.resume();

    this.gemini = new GeminiLiveClient({
      onReady: () => {
        void this.beginCapture(config);
      },
      onInputTranscript: (text, finished) => {
        this.lastSource = text;
        this.emitTranscript(text, this.lastTranslation || text, !finished);
      },
      onOutputTranscript: (text, finished) => {
        this.lastTranslation = text;
        this.emitTranscript(this.lastSource, text, !finished);
      },
      onAudioPcm: (pcm) => {
        if (config.audioOutput) {
          this.playout?.scheduleChunk(int16ToFloat32(pcm));
        }
      },
      onInterrupted: () => {
        this.playout?.close();
        this.playout = new AudioPlayoutScheduler(24000);
        void this.playout.resume();
      },
      onError: (message) => {
        this.emit({ type: 'CAPTURE_ERROR', error: message });
      },
      onClose: () => {},
    });

    await this.gemini.connect({
      apiKey: config.apiKey,
      sourceLanguage: config.sourceLanguage,
      targetLanguage: config.targetLanguage,
      voice: config.voice,
      thinkingLevel: config.thinkingLevel,
      audioOutput: config.audioOutput,
    });
  }

  private async beginCapture(config: GeminiSessionConfig): Promise<void> {
    await this.capture.start(config.streamId, (chunk, hasSpeech) => {
      if (config.vadEnabled && !hasSpeech) return;
      const stats = accumulateChunkStats(this.bytesSent, this.chunksSent, chunk);
      this.bytesSent = stats.bytesCaptured;
      this.chunksSent = stats.chunkCount;
      this.gemini?.sendPcm16(chunk);
      this.emit({
        type: 'AUDIO_CHUNK_STATS',
        bytes: this.bytesSent,
        chunkCount: this.chunksSent,
      });
    });
    this.emit({ type: 'CAPTURE_STARTED' });
  }

  private emitTranscript(
    sourceText: string,
    translatedText: string,
    isPartial: boolean,
  ): void {
    this.emit({
      type: 'GEMINI_TRANSCRIPT',
      sourceText,
      translatedText,
      isPartial,
    });
  }

  stop(): void {
    this.capture.stop();
    this.gemini?.close();
    this.gemini = null;
    this.playout?.close();
    this.playout = null;
    this.bytesSent = 0;
    this.chunksSent = 0;
    this.lastSource = '';
    this.lastTranslation = '';
    this.emit({ type: 'CAPTURE_STOPPED' });
  }
}
