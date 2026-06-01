import { useEffect, useState } from 'react';
import { getSettings, saveSettings } from '@/lib/storage/settings';

export function ConsentBanner() {
  const [accepted, setAccepted] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void getSettings().then((s) => {
      setAccepted(s.consentAccepted);
      setLoading(false);
    });
  }, []);

  const accept = async () => {
    await saveSettings({ consentAccepted: true });
    setAccepted(true);
  };

  if (loading || accepted) return null;

  return (
    <div className="mb-4 rounded-lg border border-amber-700/60 bg-amber-950/50 p-3 text-xs text-amber-100">
      <p className="font-medium text-amber-200">Privacy & processing notice</p>
      <p className="mt-2 leading-relaxed text-amber-100/90">
        AnyLang-AI (RT Dubber) captures tab audio for real-time translation. With
        cloud mode, audio is sent to third-party APIs (e.g. Deepgram, DeepL). We
        do not store recordings on our servers. You are responsible for complying
        with copyright laws in your jurisdiction. No export or save feature is
        provided.
      </p>
      <button
        type="button"
        onClick={() => void accept()}
        className="mt-3 w-full rounded-md bg-amber-600 py-2 text-sm font-medium text-white hover:bg-amber-500"
      >
        I understand — continue
      </button>
    </div>
  );
}
