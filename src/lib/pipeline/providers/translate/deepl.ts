import type { TranslateProvider } from './types';

export function createDeepLTranslate(): TranslateProvider {
  return {
    async translate(text, { sourceLanguage, targetLanguage, apiKey }) {
      if (!apiKey) {
        throw new Error('DeepL API key is required');
      }
      const body = new URLSearchParams({
        text,
        target_lang: targetLanguage.toUpperCase(),
      });
      if (sourceLanguage !== 'auto') {
        body.set('source_lang', sourceLanguage.toUpperCase());
      }

      const res = await fetch('https://api-free.deepl.com/v2/translate', {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${apiKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      });

      if (!res.ok) {
        throw new Error(`DeepL error: ${res.status}`);
      }

      const json = (await res.json()) as {
        translations?: { text: string }[];
      };
      return json.translations?.[0]?.text ?? text;
    },
  };
}
