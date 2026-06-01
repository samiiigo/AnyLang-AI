import type { SttProviderId } from '@/lib/storage/settings';
import { createDeepgramStt } from './deepgram';
import { createNoopStt } from './noop';
import type { SttProvider } from './types';

export function createSttProvider(id: SttProviderId): SttProvider {
  switch (id) {
    case 'deepgram':
      return createDeepgramStt();
    case 'noop':
    default:
      return createNoopStt();
  }
}

export type { SttProvider } from './types';
