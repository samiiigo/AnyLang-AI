import type { TranscriptPipeline } from './TranscriptPipeline';
import { saveSession } from '@/lib/storage/settings';

const OFFSCREEN_URL = 'offscreen.html';
const OFFSCREEN_REASON = 'USER_MEDIA' as const;
const OFFSCREEN_JUSTIFICATION =
  'Capture tab audio for real-time translation';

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

export async function startTabCapture(
  tabId: number,
  pipeline: TranscriptPipeline,
): Promise<void> {
  await ensureOffscreenDocument();
  const streamId = await getTabMediaStreamId(tabId);

  const response = (await chrome.runtime.sendMessage({
    type: 'START_TAB_CAPTURE',
    streamId,
    target: 'offscreen',
  })) as { ok?: boolean; error?: string } | undefined;

  if (response && !response.ok) {
    throw new Error(response.error ?? 'Offscreen capture failed');
  }

  await saveSession({
    capturing: true,
    tabId,
    chunkCount: 0,
    bytesCaptured: 0,
    lastError: null,
  });

  const settings = await import('@/lib/storage/settings').then((m) =>
    m.getSettings(),
  );
  await pipeline.start(settings);
}

export async function stopTabCapture(
  pipeline: TranscriptPipeline,
): Promise<void> {
  pipeline.stop();
  await chrome.runtime.sendMessage({
    type: 'STOP_CAPTURE',
    target: 'offscreen',
  });
  await closeOffscreenDocument();
  await saveSession({ capturing: false, tabId: null });
}
