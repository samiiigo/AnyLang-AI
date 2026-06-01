import { arrayBufferToBase64, base64ToArrayBuffer } from '@/lib/audio/base64';

export const GEMINI_LIVE_MODEL = 'models/gemini-3.1-flash-live-preview';

const WS_BASE =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

export type GeminiThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export interface GeminiLiveConfig {
  apiKey: string;
  sourceLanguage: string;
  targetLanguage: string;
  voice?: string;
  thinkingLevel?: GeminiThinkingLevel;
  /** When false, request TEXT-only responses (subtitles, no dubbed audio) */
  audioOutput?: boolean;
}

export interface GeminiLiveCallbacks {
  onReady: () => void;
  onInputTranscript: (text: string, finished: boolean) => void;
  onOutputTranscript: (text: string, finished: boolean) => void;
  onAudioPcm: (pcm24k: ArrayBuffer) => void;
  onInterrupted: () => void;
  onError: (message: string) => void;
  onClose: () => void;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  ja: 'Japanese',
  zh: 'Chinese',
  ko: 'Korean',
  pt: 'Portuguese',
};

function languageLabel(code: string): string {
  return LANGUAGE_NAMES[code] ?? code;
}

function buildSystemInstruction(source: string, target: string): string {
  const from = languageLabel(source);
  const to = languageLabel(target);
  return (
    `You are a simultaneous interpreter for RT Dubber (AnyLang-AI). ` +
    `The user is listening to audio in ${from}. ` +
    `Translate all spoken content into ${to} immediately. ` +
    `Speak only the ${to} translation in your audio output — do not add commentary, ` +
    `greetings, or answers to questions directed at the original speaker. ` +
    `Match the tone and pace of the source when possible.`
  );
}

function thinkingLevelEnum(level: GeminiThinkingLevel): string {
  return level.toUpperCase();
}

/** Google Gemini Live API — gemini-3.1-flash-live-preview (RTD §5.2) */
export class GeminiLiveClient {
  private ws: WebSocket | null = null;
  private callbacks: GeminiLiveCallbacks;
  private config: GeminiLiveConfig | null = null;
  private setupDone = false;

  constructor(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  }

  async connect(config: GeminiLiveConfig): Promise<void> {
    this.close();
    this.config = config;
    this.setupDone = false;

    const url = `${WS_BASE}?key=${encodeURIComponent(config.apiKey)}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    await new Promise<void>((resolve, reject) => {
      ws.onopen = () => resolve();
      ws.onerror = () => reject(new Error('Gemini Live WebSocket connection failed'));
      ws.onclose = (ev) => {
        if (!this.setupDone) {
          reject(new Error(`Gemini Live closed before setup (${ev.code})`));
        }
      };
    });

    ws.onmessage = (ev) => this.handleMessage(ev.data);
    ws.onerror = () => this.callbacks.onError('Gemini Live WebSocket error');
    ws.onclose = () => {
      this.setupDone = false;
      this.callbacks.onClose();
    };

    const modalities = config.audioOutput !== false ? ['AUDIO', 'TEXT'] : ['TEXT'];

    ws.send(
      JSON.stringify({
        setup: {
          model: GEMINI_LIVE_MODEL,
          generationConfig: {
            responseModalities: modalities,
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: config.voice ?? 'Puck',
                },
              },
            },
            thinkingConfig: {
              thinkingLevel: thinkingLevelEnum(config.thinkingLevel ?? 'minimal'),
            },
          },
          systemInstruction: {
            parts: [{ text: buildSystemInstruction(config.sourceLanguage, config.targetLanguage) }],
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      }),
    );
  }

  sendPcm16(chunk: ArrayBuffer): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.setupDone) {
      return;
    }

    const data = arrayBufferToBase64(chunk);
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          audio: {
            mimeType: 'audio/pcm;rate=16000',
            data,
          },
        },
      }),
    );
  }

  close(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
    this.ws = null;
    this.setupDone = false;
    this.config = null;
  }

  private handleMessage(raw: string | ArrayBuffer | Blob): void {
    void this.parseMessage(raw);
  }

  private async parseMessage(raw: string | ArrayBuffer | Blob): Promise<void> {
    try {
      const text =
        typeof raw === 'string'
          ? raw
          : raw instanceof Blob
            ? await raw.text()
            : new TextDecoder().decode(raw);

      const msg = JSON.parse(text) as Record<string, unknown>;

      if (msg.setupComplete != null || msg.setup_complete != null) {
        this.setupDone = true;
        this.callbacks.onReady();
        return;
      }

      if (msg.goAway != null || msg.go_away != null) {
        this.callbacks.onError('Gemini Live session ending (goAway)');
        return;
      }

      const serverContent = (msg.serverContent ?? msg.server_content) as
        | Record<string, unknown>
        | undefined;

      if (serverContent?.interrupted) {
        this.callbacks.onInterrupted();
      }

      const inputTx = (serverContent?.inputTranscription ??
        serverContent?.input_transcription) as { text?: string } | undefined;
      if (inputTx?.text) {
        this.callbacks.onInputTranscript(inputTx.text, false);
      }

      const outputTx = (serverContent?.outputTranscription ??
        serverContent?.output_transcription) as { text?: string } | undefined;
      if (outputTx?.text) {
        const finished = Boolean(serverContent?.turnComplete ?? serverContent?.turn_complete);
        this.callbacks.onOutputTranscript(outputTx.text, finished);
      }

      const modelTurn = (serverContent?.modelTurn ?? serverContent?.model_turn) as
        | { parts?: Record<string, unknown>[] }
        | undefined;

      const parts = modelTurn?.parts ?? [];
      for (const part of parts) {
        const inline = (part.inlineData ?? part.inline_data) as
          | { mimeType?: string; mime_type?: string; data?: string }
          | undefined;
        if (!inline?.data) continue;
        const mime = inline.mimeType ?? inline.mime_type ?? '';
        if (mime.includes('audio/pcm') || mime.includes('audio/L16')) {
          this.callbacks.onAudioPcm(base64ToArrayBuffer(inline.data));
        }
        const text = part.text as string | undefined;
        if (text) {
          const finished = Boolean(serverContent?.turnComplete ?? serverContent?.turn_complete);
          this.callbacks.onOutputTranscript(text, finished);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse Gemini message';
      this.callbacks.onError(message);
    }
  }
}
