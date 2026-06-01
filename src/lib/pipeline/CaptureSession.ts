import type { TranscriptPipeline } from './TranscriptPipeline';
import { resolveGeminiApiKey } from '@/lib/auth/resolveApiKey';
import { getSettings, saveSession } from '@/lib/storage/settings';

const OFFSCREEN_URL = 'offscreen.html';
const OFFSCREEN_REASON = 'USER_MEDIA' as const;
const OFFSCREEN_JUSTIFICATION =
  'Capture tab audio for real-time translation (RT Dubber / AnyLang-AI)';

export async function ensureOffscreenDocument(): Promise<void> {
  const existing = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType],
  });
  if (existing.length > 0) return;

  await chrome.offscreen.createDocument({
    url: chrome.runtime.getURL(OFFSCREEN_URL),
    reasons: [OFFSCREEN_REASON],
    justification: OFFSCREEN_JUSTIFICATION,
  });
}

export async function closeOffscreenDocument(): Promise<void> {
  const existing = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType],
  });
  if (existing.length === 0) return;
  await chrome.offscreen.closeDocument();
}

export async function getActiveTabId(): Promise<number> {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (!tab?.id) {
    throw new Error('No active tab found');
  }
  return tab.id;
}

export async function getTabMediaStreamId(tabId: number): Promise<string> {
  return chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
}

export async function sendToOffscreen(
  message: Record<string, unknown>,
): Promise<{ ok?: boolean; error?: string }> {
  return chrome.runtime.sendMessage({ ...message, target: 'offscreen' }) as Promise<{
    ok?: boolean;
    error?: string;
  }>;
}

export async function startTabCapture(
  tabId: number,
  pipeline: TranscriptPipeline,
): Promise<void> {
  await ensureOffscreenDocument();
  const settings = await getSettings();
  const streamId = await getTabMediaStreamId(tabId);

  const offscreenMsg: Record<string, unknown> = {
    type: 'START_TAB_CAPTURE',
    streamId,
    vadEnabled: settings.vadEnabled,
    mode: settings.pipelineMode === 'gemini-live' ? 'gemini-live' : 'cascaded',
  };

  if (settings.pipelineMode === 'gemini-live' && settings.cloudEnabled) {
    const apiKey = await resolveGeminiApiKey(settings);
    offscreenMsg.gemini = {
      apiKey,
      sourceLanguage: settings.sourceLanguage,
      targetLanguage: settings.targetLanguage,
      voice: settings.geminiVoice,
      thinkingLevel: settings.geminiThinkingLevel,
      audioOutput: settings.ttsEnabled,
    };
  }

  const response = await sendToOffscreen(offscreenMsg);

  if (response && response.ok === false) {
    throw new Error(response.error ?? 'Offscreen capture failed');
  }

  await saveSession({
    capturing: true,
    tabId,
    chunkCount: 0,
    bytesCaptured: 0,
    lastError: null,
  });

  if (settings.pipelineMode !== 'gemini-live') {
    await pipeline.start(settings);
  }
}

export async function stopTabCapture(
  pipeline: TranscriptPipeline,
): Promise<void> {
  pipeline.stop();
  await sendToOffscreen({ type: 'STOP_CAPTURE' });
  await closeOffscreenDocument();
  await saveSession({ capturing: false, tabId: null });
}
