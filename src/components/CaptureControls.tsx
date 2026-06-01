import { sendToBackground } from '@/lib/messaging/send';
import { useSessionStore } from '@/lib/storage/sessionStore';

interface CaptureControlsProps {
  compact?: boolean;
}

export function CaptureControls({ compact = false }: CaptureControlsProps) {
  const capturing = useSessionStore((s) => s.capturing);
  const lastError = useSessionStore((s) => s.lastError);
  const chunkCount = useSessionStore((s) => s.chunkCount);
  const bytesCaptured = useSessionStore((s) => s.bytesCaptured);

  const start = async () => {
    const res = await sendToBackground({ type: 'START_CAPTURE' });
    if (!res.ok) {
      alert(res.error);
    }
  };

  const stop = async () => {
    await sendToBackground({ type: 'STOP_CAPTURE' });
  };

  const openPanel = async () => {
    await sendToBackground({ type: 'OPEN_SIDE_PANEL' });
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="flex flex-wrap gap-2">
        {!capturing ? (
          <button
            type="button"
            onClick={() => void start()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Start translation
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void stop()}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
          >
            Stop
          </button>
        )}
        {!compact && (
          <button
            type="button"
            onClick={() => void openPanel()}
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
          >
            Open side panel
          </button>
        )}
      </div>

      {capturing && (
        <p className="text-xs text-slate-400">
          {chunkCount} chunks · {(bytesCaptured / 1024).toFixed(1)} KB captured
        </p>
      )}

      {lastError && (
        <p className="rounded-md bg-red-950/80 px-3 py-2 text-sm text-red-300">
          {lastError}
        </p>
      )}
    </div>
  );
}
