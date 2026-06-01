import { accumulateChunkStats } from '@/lib/audio/chunkStats';
import {
  getActiveTabId,
  startTabCapture,
  stopTabCapture,
} from '@/lib/pipeline/CaptureSession';
import { TranscriptPipeline } from '@/lib/pipeline/TranscriptPipeline';
import type {
  BackgroundRequest,
  BackgroundResponse,
  OffscreenEvent,
  UiBroadcast,
} from '@/lib/messaging/types';
import {
  appendTranscriptLine,
  DEFAULT_SETTINGS,
  getSession,
  getSettings,
  saveSession,
} from '@/lib/storage/settings';

export default defineBackground(() => {
  const pipeline = new TranscriptPipeline(
    {
      onError: async (message) => {
        await saveSession({ lastError: message });
        broadcast({ type: 'SESSION_UPDATED', session: await getSession() });
      },
      onSessionActivity: async () => {
        broadcast({ type: 'SESSION_UPDATED', session: await getSession() });
      },
    },
    DEFAULT_SETTINGS,
  );

  browser.runtime.onMessage.addListener(
    (message: unknown, sender, sendResponse) => {
      const msg = message as Record<string, unknown>;

      if (msg.target === 'offscreen') {
        return false;
      }

      if (isOffscreenEvent(msg, sender)) {
        void handleOffscreenEvent(msg).then(() => sendResponse({ ok: true }));
        return true;
      }

      void handleBackgroundRequest(msg as BackgroundRequest)
        .then(sendResponse)
        .catch((err: unknown) => {
          const error = err instanceof Error ? err.message : 'Unknown error';
          sendResponse({ ok: false, error } satisfies BackgroundResponse);
        });
      return true;
    },
  );

  browser.action.onClicked.addListener(async (tab) => {
    if (tab.id) {
      await browser.sidePanel.open({ tabId: tab.id });
    }
  });

  async function handleBackgroundRequest(
    msg: BackgroundRequest,
  ): Promise<BackgroundResponse> {
    switch (msg.type) {
      case 'GET_SESSION':
        return { ok: true, session: await getSession() };

      case 'START_CAPTURE': {
        const tabId = msg.tabId ?? (await getActiveTabId());
        const settings = await getSettings();
        if (settings.cloudEnabled && !settings.deepgramApiKey) {
          return {
            ok: false,
            error: 'Add a Deepgram API key in Options or disable cloud mode',
          };
        }
        await startTabCapture(tabId, pipeline);
        broadcast({
          type: 'SESSION_UPDATED',
          session: await getSession(),
        });
        if (!settings.cloudEnabled) {
          await appendTranscriptLine({
            sourceText: 'Capturing tab audio locally…',
            translatedText:
              'Enable cloud mode in Options for live transcription and translation.',
            isPartial: false,
          });
          broadcast({
            type: 'SESSION_UPDATED',
            session: await getSession(),
          });
        }
        return { ok: true, session: await getSession() };
      }

      case 'STOP_CAPTURE': {
        await stopTabCapture(pipeline);
        broadcast({
          type: 'SESSION_UPDATED',
          session: await getSession(),
        });
        return { ok: true, session: await getSession() };
      }

      case 'OPEN_SIDE_PANEL': {
        const tabId = await getActiveTabId();
        await browser.sidePanel.open({ tabId });
        return { ok: true };
      }

      default:
        return { ok: false, error: 'Unknown message' };
    }
  }

  async function handleOffscreenEvent(event: OffscreenEvent): Promise<void> {
    switch (event.type) {
      case 'CAPTURE_STARTED':
        await saveSession({ capturing: true, lastError: null });
        break;

      case 'CAPTURE_STOPPED':
        await saveSession({ capturing: false });
        break;

      case 'AUDIO_CHUNK': {
        const session = await getSession();
        const stats = accumulateChunkStats(
          session.bytesCaptured,
          session.chunkCount,
          event.chunk,
        );
        await saveSession(stats);
        pipeline.sendAudio(event.chunk);
        broadcast({
          type: 'AUDIO_CHUNK_STATS',
          bytes: stats.bytesCaptured,
          chunkCount: stats.chunkCount,
        });
        break;
      }

      case 'CAPTURE_ERROR':
        await saveSession({ lastError: event.error, capturing: false });
        break;
    }

    broadcast({ type: 'SESSION_UPDATED', session: await getSession() });
  }

  function broadcast(payload: UiBroadcast): void {
    void browser.runtime.sendMessage(payload).catch(() => {
      // no listeners (popup/sidepanel closed)
    });
  }
});

function isOffscreenEvent(
  msg: Record<string, unknown>,
  sender: chrome.runtime.MessageSender,
): msg is OffscreenEvent {
  return (
    typeof msg.type === 'string' &&
    ['CAPTURE_STARTED', 'CAPTURE_STOPPED', 'AUDIO_CHUNK', 'CAPTURE_ERROR'].includes(
      msg.type,
    ) &&
    Boolean(sender.url?.includes('offscreen'))
  );
}
