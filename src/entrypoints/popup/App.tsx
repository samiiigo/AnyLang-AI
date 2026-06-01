import { CaptureControls } from '@/components/CaptureControls';
import { ConsentBanner } from '@/components/ConsentBanner';
import { useExtensionSession } from '@/components/useExtensionSession';

export default function App() {
  useExtensionSession();

  return (
    <main className="w-80 bg-slate-950 p-4 text-slate-100">
      <h1 className="text-lg font-semibold text-white">AnyLang-AI</h1>
      <p className="mt-1 text-xs text-slate-400">
        RT Dubber — real-time tab audio translation
      </p>
      <ConsentBanner />
      <div className="mt-2">
        <CaptureControls compact />
      </div>
      <a
        href="/options.html"
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-block text-xs text-indigo-400 hover:underline"
      >
        Settings
      </a>
    </main>
  );
}
