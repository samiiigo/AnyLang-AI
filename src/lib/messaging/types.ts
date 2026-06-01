import type { SessionState, TranscriptLine } from '@/lib/storage/settings';

/** Messages sent to the background service worker */
export type BackgroundRequest =
  | { type: 'GET_SESSION' }
  | { type: 'START_CAPTURE'; tabId?: number }
  | { type: 'STOP_CAPTURE' }
  | { type: 'OPEN_SIDE_PANEL' };

export type BackgroundResponse =
  | { ok: true; session: SessionState }
  | { ok: true }
  | { ok: false; error: string };

/** Background → UI broadcast (side panel, popup) */
export type UiBroadcast =
  | { type: 'SESSION_UPDATED'; session: SessionState }
  | { type: 'TRANSCRIPT_LINE'; line: TranscriptLine }
  | { type: 'AUDIO_CHUNK_STATS'; bytes: number; chunkCount: number }
  | { type: 'SUBTITLE_UPDATE'; subtitle: SubtitlePayload };

export type CapturePipelineMode = 'cascaded' | 'gemini-live';

/** Background ↔ offscreen document */
export type OffscreenRequest =
  | {
      type: 'START_TAB_CAPTURE';
      streamId: string;
      vadEnabled?: boolean;
      mode?: CapturePipelineMode;
      gemini?: {
        apiKey: string;
        sourceLanguage: string;
        targetLanguage: string;
        voice: string;
        thinkingLevel: 'minimal' | 'low' | 'medium' | 'high';
        audioOutput: boolean;
      };
    }
  | { type: 'STOP_CAPTURE' }
  | { type: 'SPEAK_TRANSLATION'; text: string; lang: string }
  | { type: 'PLAY_PCM_CHUNK'; chunk: ArrayBuffer };

/** Background → content script */
export type SubtitlePayload = {
  sourceText: string;
  translatedText: string;
  isPartial: boolean;
  visible: boolean;
};

export type OffscreenResponse =
  | { ok: true }
  | { ok: false; error: string };

/** Offscreen → background */
export type OffscreenEvent =
  | { type: 'CAPTURE_STARTED' }
  | { type: 'CAPTURE_STOPPED' }
  | { type: 'AUDIO_CHUNK'; chunk: ArrayBuffer; mimeType: string }
  | { type: 'AUDIO_CHUNK_STATS'; bytes: number; chunkCount: number }
  | {
      type: 'GEMINI_TRANSCRIPT';
      sourceText: string;
      translatedText: string;
      isPartial: boolean;
    }
  | { type: 'CAPTURE_ERROR'; error: string };

export type MessageTarget = 'background' | 'offscreen';
