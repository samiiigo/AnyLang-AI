import type {
  OffscreenEvent,
  OffscreenRequest,
  OffscreenResponse,
} from '@/lib/messaging/types';

let mediaStream: MediaStream | null = null;
let mediaRecorder: MediaRecorder | null = null;

function sendEvent(event: OffscreenEvent): void {
  void browser.runtime.sendMessage(event);
}

async function startTabCapture(streamId: string): Promise<void> {
  stopCapture();

  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: 'tab',
        chromeMediaSourceId: streamId,
      },
    } as MediaTrackConstraints,
    video: false,
  });

  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : 'audio/webm';

  mediaRecorder = new MediaRecorder(mediaStream, { mimeType });

  mediaRecorder.ondataavailable = async (ev) => {
    if (!ev.data.size) return;
    const buffer = await ev.data.arrayBuffer();
    sendEvent({
      type: 'AUDIO_CHUNK',
      chunk: buffer,
      mimeType,
    });
  };

  mediaRecorder.onerror = () => {
    sendEvent({ type: 'CAPTURE_ERROR', error: 'MediaRecorder error' });
  };

  mediaRecorder.start(250);
  sendEvent({ type: 'CAPTURE_STARTED' });
}

function stopCapture(): void {
  if (mediaRecorder?.state !== 'inactive') {
    try {
      mediaRecorder?.stop();
    } catch {
      // already stopped
    }
  }
  mediaRecorder = null;

  mediaStream?.getTracks().forEach((t) => t.stop());
  mediaStream = null;

  sendEvent({ type: 'CAPTURE_STOPPED' });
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
            await startTabCapture(msg.streamId);
            sendResponse({ ok: true } satisfies OffscreenResponse);
            break;
          case 'STOP_CAPTURE':
            stopCapture();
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
