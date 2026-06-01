import type { SttProvider } from './types';

/**
 * Streaming STT via Deepgram live API.
 * Requires cloudEnabled and a valid API key in options.
 */
export function createDeepgramStt(): SttProvider {
  let ws: WebSocket | null = null;
  let partialCb: (text: string) => void = () => {};
  let finalCb: (text: string) => void = () => {};

  return {
    async connect({ language, apiKey }) {
      if (!apiKey) {
        throw new Error('Deepgram API key is required');
      }
      const params = new URLSearchParams({
        model: 'nova-2',
        language,
        punctuate: 'true',
        interim_results: 'true',
        encoding: 'linear16',
        sample_rate: '16000',
        channels: '1',
      });
      ws = new WebSocket(
        `wss://api.deepgram.com/v1/listen?${params}`,
        ['token', apiKey],
      );

      await new Promise<void>((resolve, reject) => {
        if (!ws) return reject(new Error('WebSocket not created'));
        ws.onopen = () => resolve();
        ws.onerror = () => reject(new Error('Deepgram connection failed'));
      });

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string) as {
            type?: string;
            channel?: {
              alternatives?: { transcript?: string }[];
            };
            is_final?: boolean;
          };
          if (data.type !== 'Results') return;
          const transcript =
            data.channel?.alternatives?.[0]?.transcript?.trim() ?? '';
          if (!transcript) return;
          if (data.is_final) finalCb(transcript);
          else partialCb(transcript);
        } catch {
          // ignore malformed frames
        }
      };
    },

    sendAudio(chunk) {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(chunk);
      }
    },

    onPartial(cb) {
      partialCb = cb;
    },

    onFinal(cb) {
      finalCb = cb;
    },

    close() {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'CloseStream' }));
        ws.close();
      }
      ws = null;
    },
  };
}
