export type SttProviderId = 'noop' | 'deepgram';
export type TranslateProviderId = 'noop' | 'deepl';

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
  cloudEnabled: boolean;
  sourceLanguage: string;
  targetLanguage: string;
  sttProvider: SttProviderId;
  translateProvider: TranslateProviderId;
  deepgramApiKey: string;
  deeplApiKey: string;
}

export const DEFAULT_SETTINGS: UserSettings = {
  cloudEnabled: false,
  sourceLanguage: 'en',
  targetLanguage: 'es',
  sttProvider: 'noop',
  translateProvider: 'noop',
  deepgramApiKey: '',
  deeplApiKey: '',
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
