/**
 * RTD §5.5 — fetch short-lived session token from RT Dubber auth backend.
 */
export async function fetchEphemeralToken(
  backendUrl: string,
  provider: 'openai' | 'deepgram' | 'gemini' = 'openai',
): Promise<string> {
  const base = backendUrl.replace(/\/$/, '');
  const res = await fetch(`${base}/v1/session/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Auth backend error (${res.status}): ${text}`);
  }

  const json = (await res.json()) as { token?: string; client_secret?: string };
  const token = json.token ?? json.client_secret;
  if (!token) {
    throw new Error('Auth backend did not return a token');
  }
  return token;
}
