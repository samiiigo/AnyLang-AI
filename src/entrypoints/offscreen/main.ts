import { AudioPlayoutScheduler } from '@/lib/audio/AudioPlayoutScheduler';
import { int16ToFloat32 } from '@/lib/audio/pcm';
import { stopSpeaking, speakTranslation } from '@/lib/audio/tts';
import { TabAudioCapture } from '@/lib/audio/TabAudioCapture';
import { GeminiCaptureSession } from './geminiSession';
import type {
  OffscreenEvent,
  OffscreenRequest,
  OffscreenResponse,
} from '@/lib/messaging/types';

const capture = new TabAudioCapture();
let geminiSession: GeminiCaptureSession | null = null;
let playout: AudioPlayoutScheduler | null = null;
let vadSuppress = true;

function sendEvent(event: OffscreenEvent): void {
  void browser.runtime.sendMessage(event);
}

async function startCascadedCapture(
  streamId: string,
  vadEnabled: boolean,
): Promise<void> {
  stopAll();
  vadSuppress = vadEnabled;
  playout = new AudioPlayoutScheduler(24000);
  await playout.resume();

  await capture.start(streamId, (chunk, hasSpeech) => {
    if (vadSuppress && !hasSpeech) return;
    sendEvent({
      type: 'AUDIO_CHUNK',
      chunk,
      mimeType: 'audio/pcm;rate=16000',
    });
  });

  sendEvent({ type: 'CAPTURE_STARTED' });
}

function stopCascadedCapture(): void {
  capture.stop();
  stopSpeaking();
  playout?.close();
  playout = null;
}

function stopAll(): void {
  stopCascadedCapture();
  if (geminiSession) {
    geminiSession.stop();
    geminiSession = null;
  } else {
    sendEvent({ type: 'CAPTURE_STOPPED' });
  }
}

browser.runtime.onMessage.addListener(
  (message: unknown, _sender, sendResponse) => {
    const msg = message as OffscreenRequest & { target?: string };

    if (msg.target && msg.target !== 'offscreen') {
      return false;
    }

    void (async () => {
      try {
        switch (msg.type) {
          case 'START_TAB_CAPTURE':
            if (msg.mode === 'gemini-live' && msg.gemini) {
              geminiSession = new GeminiCaptureSession(sendEvent);
              await geminiSession.start({
                streamId: msg.streamId,
                apiKey: msg.gemini.apiKey,
                sourceLanguage: msg.gemini.sourceLanguage,
                targetLanguage: msg.gemini.targetLanguage,
                vadEnabled: msg.vadEnabled ?? true,
                voice: msg.gemini.voice,
                thinkingLevel: msg.gemini.thinkingLevel,
                audioOutput: msg.gemini.audioOutput,
              });
            } else {
              await startCascadedCapture(msg.streamId, msg.vadEnabled ?? true);
            }
            sendResponse({ ok: true } satisfies OffscreenResponse);
            break;
          case 'STOP_CAPTURE':
            stopAll();
            sendResponse({ ok: true } satisfies OffscreenResponse);
            break;
          case 'SPEAK_TRANSLATION':
            await playout?.resume();
            speakTranslation(msg.text, msg.lang);
            sendResponse({ ok: true } satisfies OffscreenResponse);
            break;
          case 'PLAY_PCM_CHUNK':
            await playout?.resume();
            playout?.scheduleChunk(int16ToFloat32(msg.chunk));
            sendResponse({ ok: true } satisfies OffscreenResponse);
            break;
          default:
            return;
        }
      } catch (err) {
        const error = err instanceof Error ? err.message : 'Capture failed';
        sendEvent({ type: 'CAPTURE_ERROR', error });
        sendResponse({ ok: false, error } satisfies OffscreenResponse);
      }
    })();

    return true;
  },
);
