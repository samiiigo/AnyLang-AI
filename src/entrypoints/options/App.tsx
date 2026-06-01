import { useCallback, useEffect, useState } from 'react';
import type { UserSettings } from '@/lib/storage/settings';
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
    <main className="mx-auto max-w-xl bg-slate-950 p-8 text-slate-100">
      <h1 className="text-2xl font-semibold text-white">AnyLang-AI Settings</h1>
      <p className="mt-2 text-sm text-slate-400">
        API keys are stored in{' '}
        <code className="text-indigo-300">chrome.storage.sync</code> on this
        device only.
      </p>

      <form
        className="mt-8 space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave();
        }}
      >
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={settings.cloudEnabled}
            onChange={(e) => update('cloudEnabled', e.target.checked)}
            className="h-4 w-4 rounded border-slate-600"
          />
          <span>
            <span className="font-medium">Cloud mode</span>
            <span className="mt-0.5 block text-xs text-slate-500">
              Send audio to STT and translation providers (requires API keys)
            </span>
          </span>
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

        {settings.cloudEnabled && (
          <>
            <label className="block">
              <span className="text-sm text-slate-400">STT provider</span>
              <select
                value={settings.sttProvider}
                onChange={(e) =>
                  update('sttProvider', e.target.value as UserSettings['sttProvider'])
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
              >
                <option value="noop">None (local capture only)</option>
                <option value="deepgram">Deepgram</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm text-slate-400">Translate provider</span>
              <select
                value={settings.translateProvider}
                onChange={(e) =>
                  update(
                    'translateProvider',
                    e.target.value as UserSettings['translateProvider'],
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
              >
                <option value="noop">None</option>
                <option value="deepl">DeepL</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm text-slate-400">Deepgram API key</span>
              <input
                type="password"
                value={settings.deepgramApiKey}
                onChange={(e) => update('deepgramApiKey', e.target.value)}
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
                placeholder="Required for Deepgram STT"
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
                placeholder="Required for DeepL translation"
              />
            </label>
          </>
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
