export type SttProviderId = 'noop' | 'deepgram';
export type TranslateProviderId = 'noop' | 'deepl';
export type PipelineMode = 'cascaded' | 'gemini-live' | 'openai-realtime';
export type GeminiThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export interface TranscriptLine {
  id: string;
  sourceText: string;
  translatedText: string;
  isPartial: boolean;
  timestamp: number;
}

export interface SessionState {
  capturing: boolean;
  tabId: number | null;
  chunkCount: number;
  bytesCaptured: number;
  lines: TranscriptLine[];
  lastError: string | null;
}

export interface UserSettings {
  /** RTD §7.1 — user accepted privacy / processing notice */
  consentAccepted: boolean;
  cloudEnabled: boolean;
  sourceLanguage: string;
  targetLanguage: string;
  pipelineMode: PipelineMode;
  sttProvider: SttProviderId;
  translateProvider: TranslateProviderId;
  /** Dev fallback: keys in extension storage (not for production) */
  deepgramApiKey: string;
  deeplApiKey: string;
  /** Google AI Studio key for Gemini Live (dev); use auth backend in production */
  geminiApiKey: string;
  geminiVoice: string;
  geminiThinkingLevel: GeminiThinkingLevel;
  /** RTD §5.5 — e.g. http://localhost:8787 */
  authBackendUrl: string;
  useEphemeralTokens: boolean;
  vadEnabled: boolean;
  ttsEnabled: boolean;
  subtitlesOnPage: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  consentAccepted: false,
  cloudEnabled: false,
  sourceLanguage: 'en',
  targetLanguage: 'es',
  pipelineMode: 'gemini-live',
  sttProvider: 'deepgram',
  translateProvider: 'deepl',
  deepgramApiKey: '',
  deeplApiKey: '',
  geminiApiKey: '',
  geminiVoice: 'Puck',
  geminiThinkingLevel: 'minimal',
  authBackendUrl: 'http://localhost:8787',
  useEphemeralTokens: false,
  vadEnabled: true,
  ttsEnabled: true,
  subtitlesOnPage: true,
};

export const DEFAULT_SESSION: SessionState = {
  capturing: false,
  tabId: null,
  chunkCount: 0,
  bytesCaptured: 0,
  lines: [],
  lastError: null,
};

const SETTINGS_KEY = 'userSettings';
const SESSION_KEY = 'sessionState';

export async function getSettings(): Promise<UserSettings> {
  const result = await browser.storage.sync.get(SETTINGS_KEY);
  const stored = result[SETTINGS_KEY] as Partial<UserSettings> | undefined;
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function saveSettings(
  partial: Partial<UserSettings>,
): Promise<UserSettings> {
  const current = await getSettings();
  const next = { ...current, ...partial };
  await browser.storage.sync.set({ [SETTINGS_KEY]: next });
  return next;
}

export async function getSession(): Promise<SessionState> {
  const result = await browser.storage.session.get(SESSION_KEY);
  const stored = result[SESSION_KEY] as Partial<SessionState> | undefined;
  return { ...DEFAULT_SESSION, ...stored };
}

export async function saveSession(
  partial: Partial<SessionState>,
): Promise<SessionState> {
  const current = await getSession();
  const next = { ...current, ...partial };
  await browser.storage.session.set({ [SESSION_KEY]: next });
  return next;
}

export async function appendTranscriptLine(
  line: Omit<TranscriptLine, 'id' | 'timestamp'> & {
    id?: string;
    timestamp?: number;
  },
): Promise<SessionState> {
  const session = await getSession();
  const full: TranscriptLine = {
    id: line.id ?? crypto.randomUUID(),
    timestamp: line.timestamp ?? Date.now(),
    sourceText: line.sourceText,
    translatedText: line.translatedText,
    isPartial: line.isPartial,
  };

  const lines = [...session.lines];
  if (line.isPartial && lines.length > 0 && lines[lines.length - 1].isPartial) {
    lines[lines.length - 1] = full;
  } else if (line.isPartial) {
    lines.push(full);
  } else {
    const partialIdx = lines.findIndex((l) => l.isPartial);
    if (partialIdx >= 0) {
      lines[partialIdx] = full;
    } else {
      lines.push(full);
    }
  }

  return saveSession({ lines: lines.slice(-100) });
}

/** Map ISO-ish language codes to BCP-47 for speechSynthesis */
export function targetLangToBcp47(code: string): string {
  const map: Record<string, string> = {
    en: 'en-US',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    ja: 'ja-JP',
    zh: 'zh-CN',
    ko: 'ko-KR',
    pt: 'pt-BR',
  };
  return map[code] ?? code;
}
