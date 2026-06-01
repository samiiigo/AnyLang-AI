import { useSessionStore } from '@/lib/storage/sessionStore';

export function TranscriptList() {
  const lines = useSessionStore((s) => s.lines);

  if (lines.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Start capture on a tab with audio. Transcripts appear here when cloud
        mode is enabled.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {lines.map((line) => (
        <li
          key={line.id}
          className={`rounded-lg border border-slate-700/80 bg-slate-900/60 p-3 ${
            line.isPartial ? 'opacity-70' : ''
          }`}
        >
          <p className="text-xs text-slate-500">Source</p>
          <p className="text-sm text-slate-200">{line.sourceText}</p>
          <p className="mt-2 text-xs text-indigo-400">Translation</p>
          <p className="text-sm font-medium text-indigo-100">
            {line.translatedText}
          </p>
        </li>
      ))}
    </ul>
  );
}
