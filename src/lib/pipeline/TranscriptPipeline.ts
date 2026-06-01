import { fetchEphemeralToken } from '@/lib/auth/fetchEphemeralToken';
import { createSttProvider } from '@/lib/pipeline/providers/stt';
import { createTranslateProvider } from '@/lib/pipeline/providers/translate';
import type { UserSettings } from '@/lib/storage/settings';
import { appendTranscriptLine } from '@/lib/storage/settings';

export type PipelineCallbacks = {
  onError: (message: string) => void;
  onSessionActivity: () => void;
  onSubtitle: (payload: {
    sourceText: string;
    translatedText: string;
    isPartial: boolean;
  }) => void;
  onSpeak?: (text: string, lang: string) => void;
};

/**
 * RTD cascaded pipeline: ASR → MT → optional TTS (Phase 1).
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

    if (settings.pipelineMode === 'gemini-live') {
      // Gemini Live runs entirely in the offscreen document
      this.active = true;
      return;
    }

    if (settings.pipelineMode === 'openai-realtime') {
      if (!settings.authBackendUrl) {
        throw new Error('Set auth backend URL for OpenAI Realtime mode');
      }
      await fetchEphemeralToken(settings.authBackendUrl, 'openai');
      this.callbacks.onError(
        'OpenAI Realtime (WebRTC) is planned for Phase 1b — use Gemini Live or Cascaded mode.',
      );
      this.active = true;
      return;
    }

    let apiKey = settings.deepgramApiKey;
    if (settings.useEphemeralTokens && settings.authBackendUrl) {
      try {
        apiKey = await fetchEphemeralToken(settings.authBackendUrl, 'deepgram');
      } catch {
        // fall back to stored key for dev
      }
    }

    try {
      await this.stt.connect({
        language: settings.sourceLanguage,
        apiKey,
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
    if (this.settings.cloudEnabled && this.settings.pipelineMode === 'cascaded') {
      this.stt.sendAudio(chunk);
    }
    this.callbacks.onSessionActivity();
  }

  private emitSubtitle(
    sourceText: string,
    translatedText: string,
    isPartial: boolean,
  ): void {
    this.callbacks.onSubtitle({ sourceText, translatedText, isPartial });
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
      // keep source on partial translate failure
    }
    await appendTranscriptLine({
      sourceText,
      translatedText,
      isPartial: true,
    });
    this.emitSubtitle(sourceText, translatedText, true);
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
    this.emitSubtitle(sourceText, translatedText, false);
    if (this.settings.ttsEnabled && this.callbacks.onSpeak) {
      this.callbacks.onSpeak(
        translatedText,
        this.settings.targetLanguage,
      );
    }
    this.callbacks.onSessionActivity();
  }
}
