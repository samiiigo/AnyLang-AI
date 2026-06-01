import { create } from 'zustand';
import type { SessionState } from './settings';
import { DEFAULT_SESSION } from './settings';

interface SessionStore extends SessionState {
  setSession: (session: SessionState) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionStore>((set) => ({
  ...DEFAULT_SESSION,
  setSession: (session) => set(session),
  reset: () => set(DEFAULT_SESSION),
}));

export function subscribeToSessionStorage(): () => void {
  const hydrate = async () => {
    const result = await browser.storage.session.get('sessionState');
    const stored = result.sessionState as SessionState | undefined;
    if (stored) {
      useSessionStore.getState().setSession(stored);
    }
  };

  void hydrate();

  const onChanged = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area !== 'session' || !changes.sessionState) return;
    const next = changes.sessionState.newValue as SessionState | undefined;
    if (next) {
      useSessionStore.getState().setSession(next);
    }
  };

  browser.storage.onChanged.addListener(onChanged);
  return () => browser.storage.onChanged.removeListener(onChanged);
}
