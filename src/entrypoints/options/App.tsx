import { useCallback, useEffect, useState } from 'react';
import type { GeminiThinkingLevel, PipelineMode, UserSettings } from '@/lib/storage/settings';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/lib/storage/settings';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Chinese' },
  { code: 'ko', label: 'Korean' },
  { code: 'pt', label: 'Portuguese' },
];

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void getSettings().then(setSettings);
  }, []);

  const update = useCallback(
    <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      setSaved(false);
    },
    [],
  );

  const onSave = async () => {
    const next = await saveSettings(settings);
    setSettings(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <main className="mx-auto max-w-2xl bg-slate-950 p-8 text-slate-100">
      <h1 className="text-2xl font-semibold text-white">AnyLang-AI Settings</h1>
      <p className="mt-2 text-sm text-slate-400">
        RT Dubber Phase 1 — Chrome extension. Prefer ephemeral tokens via the auth
        backend for production (RTD §5.5).
      </p>

      <form
        className="mt-8 space-y-8"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave();
        }}
      >
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Privacy
          </h2>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.consentAccepted}
              onChange={(e) => update('consentAccepted', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-sm">I accept the privacy & processing notice</span>
          </label>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Output
          </h2>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.subtitlesOnPage}
              onChange={(e) => update('subtitlesOnPage', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-sm">Show subtitles on the captured page</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.ttsEnabled}
              onChange={(e) => update('ttsEnabled', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-sm">
              Speak translations (browser TTS until cloud TTS is added)
            </span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.vadEnabled}
              onChange={(e) => update('vadEnabled', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-sm">
              Voice activity detection — skip silence (saves API cost)
            </span>
          </label>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Cloud pipeline
          </h2>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.cloudEnabled}
              onChange={(e) => update('cloudEnabled', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-sm font-medium">Cloud mode</span>
          </label>

          <label className="block">
            <span className="text-sm text-slate-400">Pipeline mode</span>
            <select
              value={settings.pipelineMode}
              onChange={(e) =>
                update('pipelineMode', e.target.value as PipelineMode)
              }
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            >
              <option value="gemini-live">
                Gemini 3.1 Flash Live (speech-to-speech)
              </option>
              <option value="cascaded">Cascaded (Deepgram → DeepL)</option>
              <option value="openai-realtime">
                OpenAI Realtime (Phase 1b)
              </option>
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm text-slate-400">Source language</span>
              <select
                value={settings.sourceLanguage}
                onChange={(e) => update('sourceLanguage', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-slate-400">Target language</span>
              <select
                value={settings.targetLanguage}
                onChange={(e) => update('targetLanguage', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {settings.cloudEnabled && settings.pipelineMode === 'gemini-live' && (
            <>
              <label className="block">
                <span className="text-sm text-slate-400">Gemini API key</span>
                <input
                  type="password"
                  value={settings.geminiApiKey}
                  onChange={(e) => update('geminiApiKey', e.target.value)}
                  autoComplete="off"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
                  placeholder="Google AI Studio API key"
                />
              </label>
              <label className="block">
                <span className="text-sm text-slate-400">Gemini voice</span>
                <select
                  value={settings.geminiVoice}
                  onChange={(e) => update('geminiVoice', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
                >
                  {['Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede'].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm text-slate-400">Thinking level (latency)</span>
                <select
                  value={settings.geminiThinkingLevel}
                  onChange={(e) =>
                    update('geminiThinkingLevel', e.target.value as GeminiThinkingLevel)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
                >
                  <option value="minimal">Minimal (fastest)</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </>
          )}

          <label className="block">
            <span className="text-sm text-slate-400">Auth backend URL</span>
            <input
              type="url"
              value={settings.authBackendUrl}
              onChange={(e) => update('authBackendUrl', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
              placeholder="http://localhost:8787"
            />
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.useEphemeralTokens}
              onChange={(e) => update('useEphemeralTokens', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-sm">Use ephemeral tokens from auth backend</span>
          </label>
        </section>

        {settings.cloudEnabled && settings.pipelineMode === 'cascaded' && (
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Cascaded API keys
            </h2>

            <label className="block">
              <span className="text-sm text-slate-400">Deepgram API key</span>
              <input
                type="password"
                value={settings.deepgramApiKey}
                onChange={(e) => update('deepgramApiKey', e.target.value)}
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
              />
            </label>

            <label className="block">
              <span className="text-sm text-slate-400">DeepL API key</span>
              <input
                type="password"
                value={settings.deeplApiKey}
                onChange={(e) => update('deeplApiKey', e.target.value)}
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
              />
            </label>
          </section>
        )}

        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Save settings
        </button>

        {saved && (
          <p className="text-sm text-emerald-400" role="status">
            Settings saved.
          </p>
        )}
      </form>
    </main>
  );
}
