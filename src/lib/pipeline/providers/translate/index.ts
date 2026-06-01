import type { TranslateProviderId } from '@/lib/storage/settings';
import { createDeepLTranslate } from './deepl';
import { createNoopTranslate } from './noop';
import type { TranslateProvider } from './types';

export function createTranslateProvider(
  id: TranslateProviderId,
): TranslateProvider {
  switch (id) {
    case 'deepl':
      return createDeepLTranslate();
    case 'noop':
    default:
      return createNoopTranslate();
  }
}

export type { TranslateProvider } from './types';
