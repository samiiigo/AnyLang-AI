import type { SttProvider } from './types';

/** Offline / cloud-disabled STT — no transcription */
export function createNoopStt(): SttProvider {
  return {
    async connect() {},
    sendAudio() {},
    onPartial() {},
    onFinal() {},
    close() {},
  };
}
