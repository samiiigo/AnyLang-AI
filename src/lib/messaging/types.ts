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
  | { type: 'AUDIO_CHUNK_STATS'; bytes: number; chunkCount: number };

/** Background ↔ offscreen document */
export type OffscreenRequest =
  | { type: 'START_TAB_CAPTURE'; streamId: string }
  | { type: 'STOP_CAPTURE' };

export type OffscreenResponse =
  | { ok: true }
  | { ok: false; error: string };

/** Offscreen → background */
export type OffscreenEvent =
  | { type: 'CAPTURE_STARTED' }
  | { type: 'CAPTURE_STOPPED' }
  | { type: 'AUDIO_CHUNK'; chunk: ArrayBuffer; mimeType: string }
  | { type: 'CAPTURE_ERROR'; error: string };

export type MessageTarget = 'background' | 'offscreen';
