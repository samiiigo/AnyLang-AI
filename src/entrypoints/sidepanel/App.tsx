import { CaptureControls } from '@/components/CaptureControls';
import { TranscriptList } from '@/components/TranscriptList';
import { useExtensionSession } from '@/components/useExtensionSession';
import { useSessionStore } from '@/lib/storage/sessionStore';

export default function App() {
  useExtensionSession();
  const capturing = useSessionStore((s) => s.capturing);

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100">
      <header className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-semibold text-white">RT Dubber — Live subtitles</h1>
        <p className="mt-1 text-sm text-slate-400">
          {capturing
            ? 'Streaming tab audio (PCM + VAD)…'
            : 'Stopped — start from popup on the active tab'}
        </p>
      </header>

      <section className="mt-4">
        <CaptureControls />
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">
          Transcript
        </h2>
        <TranscriptList />
      </section>
    </main>
  );
}
