import { fetchEphemeralToken } from './fetchEphemeralToken';
import type { UserSettings } from '@/lib/storage/settings';

export async function resolveGeminiApiKey(
  settings: UserSettings,
): Promise<string> {
  if (settings.useEphemeralTokens && settings.authBackendUrl) {
    try {
      return await fetchEphemeralToken(settings.authBackendUrl, 'gemini');
    } catch {
      // fall through to local key
    }
  }
  if (settings.geminiApiKey) {
    return settings.geminiApiKey;
  }
  throw new Error(
    'Add a Gemini API key in Options or configure the auth backend (GEMINI_API_KEY)',
  );
}
