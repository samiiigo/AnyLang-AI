import { accumulateChunkStats } from '@/lib/audio/chunkStats';
import {
  getActiveTabId,
  sendToOffscreen,
  startTabCapture,
  stopTabCapture,
} from '@/lib/pipeline/CaptureSession';
import { TranscriptPipeline } from '@/lib/pipeline/TranscriptPipeline';
import type {
  BackgroundRequest,
  BackgroundResponse,
  OffscreenEvent,
  SubtitlePayload,
  UiBroadcast,
} from '@/lib/messaging/types';
import {
  appendTranscriptLine,
  DEFAULT_SETTINGS,
  getSession,
  getSettings,
  saveSession,
  targetLangToBcp47,
} from '@/lib/storage/settings';

export default defineBackground(() => {
  let captureTabId: number | null = null;

  const pipeline = new TranscriptPipeline(
    {
      onError: async (message) => {
        await saveSession({ lastError: message });
        broadcast({ type: 'SESSION_UPDATED', session: await getSession() });
      },
      onSessionActivity: async () => {
        broadcast({ type: 'SESSION_UPDATED', session: await getSession() });
      },
      onSubtitle: (subtitle) => {
        void pushSubtitle(subtitle);
      },
      onSpeak: (text, lang) => {
        void getSettings().then((s) => {
          if (s.pipelineMode === 'gemini-live' && s.cloudEnabled) return;
          void sendToOffscreen({
            type: 'SPEAK_TRANSLATION',
            text,
            lang: targetLangToBcp47(lang),
          });
        });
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
        const settings = await getSettings();
        if (!settings.consentAccepted) {
          return {
            ok: false,
            error: 'Accept the privacy notice in the popup before starting',
          };
        }
        const tabId = msg.tabId ?? (await getActiveTabId());
        captureTabId = tabId;

        if (settings.cloudEnabled && settings.pipelineMode === 'cascaded') {
          const hasKey =
            settings.deepgramApiKey ||
            (settings.useEphemeralTokens && settings.authBackendUrl);
          if (!hasKey && settings.sttProvider === 'deepgram') {
            return {
              ok: false,
              error:
                'Add a Deepgram API key or enable ephemeral tokens with auth backend',
            };
          }
        }

        if (settings.cloudEnabled && settings.pipelineMode === 'gemini-live') {
          const hasGemini =
            settings.geminiApiKey ||
            (settings.useEphemeralTokens && settings.authBackendUrl);
          if (!hasGemini) {
            return {
              ok: false,
              error:
                'Add a Gemini API key in Options or configure the auth backend',
            };
          }
        }

        await startTabCapture(tabId, pipeline);
        broadcast({
          type: 'SESSION_UPDATED',
          session: await getSession(),
        });

        if (!settings.cloudEnabled) {
          const hint =
            settings.pipelineMode === 'gemini-live'
              ? 'Enable cloud mode for Gemini 3.1 Flash Live translation.'
              : 'Enable cloud mode in Options for live transcription and translation.';
          await appendTranscriptLine({
            sourceText: 'Listening to tab audio…',
            translatedText: hint,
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
        captureTabId = null;
        await pushSubtitle({
          sourceText: '',
          translatedText: '',
          isPartial: false,
          visible: false,
        });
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

      case 'AUDIO_CHUNK_STATS':
        await saveSession({
          bytesCaptured: event.bytes,
          chunkCount: event.chunkCount,
        });
        broadcast({
          type: 'AUDIO_CHUNK_STATS',
          bytes: event.bytes,
          chunkCount: event.chunkCount,
        });
        break;

      case 'GEMINI_TRANSCRIPT':
        await appendTranscriptLine({
          sourceText: event.sourceText,
          translatedText: event.translatedText,
          isPartial: event.isPartial,
        });
        await pushSubtitle({
          sourceText: event.sourceText,
          translatedText: event.translatedText,
          isPartial: event.isPartial,
        });
        break;

      case 'CAPTURE_ERROR':
        await saveSession({ lastError: event.error, capturing: false });
        break;
    }

    broadcast({ type: 'SESSION_UPDATED', session: await getSession() });
  }

  async function pushSubtitle(
    subtitle: Omit<SubtitlePayload, 'visible'> & { visible?: boolean },
  ): Promise<void> {
    const settings = await getSettings();
    const payload: SubtitlePayload = {
      sourceText: subtitle.sourceText,
      translatedText: subtitle.translatedText,
      isPartial: subtitle.isPartial,
      visible: subtitle.visible ?? Boolean(subtitle.translatedText),
    };

    broadcast({ type: 'SUBTITLE_UPDATE', subtitle: payload });

    if (!settings.subtitlesOnPage || captureTabId == null) return;

    try {
      await browser.tabs.sendMessage(captureTabId, {
        type: 'SUBTITLE_UPDATE',
        subtitle: payload,
      });
    } catch {
      // content script not injected on this tab
    }
  }

  function broadcast(payload: UiBroadcast): void {
    void browser.runtime.sendMessage(payload).catch(() => {});
  }
});

function isOffscreenEvent(
  msg: Record<string, unknown>,
  sender: chrome.runtime.MessageSender,
): msg is OffscreenEvent {
  return (
    typeof msg.type === 'string' &&
    [
      'CAPTURE_STARTED',
      'CAPTURE_STOPPED',
      'AUDIO_CHUNK',
      'AUDIO_CHUNK_STATS',
      'GEMINI_TRANSCRIPT',
      'CAPTURE_ERROR',
    ].includes(msg.type) &&
    Boolean(sender.url?.includes('offscreen'))
  );
}
