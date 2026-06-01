import { useEffect } from 'react';
import type { UiBroadcast } from '@/lib/messaging/types';
import { sendToBackground } from '@/lib/messaging/send';
import { subscribeToSessionStorage, useSessionStore } from '@/lib/storage/sessionStore';

/** Hydrate session from storage + background, listen for live updates */
export function useExtensionSession(): void {
  const setSession = useSessionStore((s) => s.setSession);

  useEffect(() => {
    const unsubStorage = subscribeToSessionStorage();

    void sendToBackground({ type: 'GET_SESSION' }).then((res) => {
      if (res.ok && 'session' in res) {
        setSession(res.session);
      }
    });

    const onMessage = (msg: UiBroadcast) => {
      if (msg.type === 'SESSION_UPDATED') {
        setSession(msg.session);
      }
    };

    browser.runtime.onMessage.addListener(onMessage);
    return () => {
      unsubStorage();
      browser.runtime.onMessage.removeListener(onMessage);
    };
  }, [setSession]);
}
