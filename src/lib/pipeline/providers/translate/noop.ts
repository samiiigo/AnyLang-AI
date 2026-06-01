import type { TranslateProvider } from './types';

export function createNoopTranslate(): TranslateProvider {
  return {
    async translate(text) {
      return text;
    },
  };
}
