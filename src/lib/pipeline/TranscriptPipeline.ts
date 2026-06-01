import { createSttProvider } from '@/lib/pipeline/providers/stt';
import { createTranslateProvider } from '@/lib/pipeline/providers/translate';
import type { UserSettings } from '@/lib/storage/settings';
import { appendTranscriptLine } from '@/lib/storage/settings';

export type PipelineCallbacks = {
  onError: (message: string) => void;
  onSessionActivity: () => void;
};

/**
 * Hybrid pipeline: forwards audio to STT when cloud is enabled,
 * then translates final/partial text via the configured translate provider.
 */
export class TranscriptPipeline {
  private stt = createSttProvider('noop');
  private translate = createTranslateProvider('noop');
  private settings: UserSettings;
  private active = false;

  constructor(
    private callbacks: PipelineCallbacks,
    settings: UserSettings,
  ) {
    this.settings = settings;
  }

  async start(settings: UserSettings): Promise<void> {
    this.settings = settings;
    this.stt.close();
    this.stt = createSttProvider(
      settings.cloudEnabled ? settings.sttProvider : 'noop',
    );
    this.translate = createTranslateProvider(
      settings.cloudEnabled ? settings.translateProvider : 'noop',
    );

    if (!settings.cloudEnabled) {
      this.active = true;
      return;
    }

    try {
      await this.stt.connect({
        language: settings.sourceLanguage,
        apiKey: settings.deepgramApiKey,
      });
      this.stt.onPartial((text) => void this.handlePartial(text));
      this.stt.onFinal((text) => void this.handleFinal(text));
      this.active = true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to start STT';
      this.callbacks.onError(message);
      throw err;
    }
  }

  stop(): void {
    this.active = false;
    this.stt.close();
  }

  sendAudio(chunk: ArrayBuffer): void {
    if (!this.active) return;
    if (this.settings.cloudEnabled) {
      this.stt.sendAudio(chunk);
    }
    this.callbacks.onSessionActivity();
  }

  private async handlePartial(sourceText: string): Promise<void> {
    let translatedText = sourceText;
    try {
      translatedText = await this.translate.translate(sourceText, {
        sourceLanguage: this.settings.sourceLanguage,
        targetLanguage: this.settings.targetLanguage,
        apiKey: this.settings.deeplApiKey,
      });
    } catch {
      // keep source text on translate failure for partials
    }
    await appendTranscriptLine({
      sourceText,
      translatedText,
      isPartial: true,
    });
    this.callbacks.onSessionActivity();
  }

  private async handleFinal(sourceText: string): Promise<void> {
    let translatedText = sourceText;
    try {
      translatedText = await this.translate.translate(sourceText, {
        sourceLanguage: this.settings.sourceLanguage,
        targetLanguage: this.settings.targetLanguage,
        apiKey: this.settings.deeplApiKey,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Translation failed';
      this.callbacks.onError(message);
    }
    await appendTranscriptLine({
      sourceText,
      translatedText,
      isPartial: false,
    });
    this.callbacks.onSessionActivity();
  }
}
