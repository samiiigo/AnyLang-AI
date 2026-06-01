/**
 * RT Dubber auth backend (RTD §5.5) — issues short-lived tokens for the extension.
 * Never ship master API keys inside the Chrome package.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '.env') });

const app = express();
const port = Number(process.env.PORT ?? 8787);

app.use(cors({ origin: true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'rt-dubber-auth' });
});

app.post('/v1/session/token', async (req, res) => {
  const provider = req.body?.provider ?? 'openai';

  try {
    if (provider === 'openai') {
      const key = process.env.OPENAI_API_KEY;
      if (!key) {
        return res.status(500).json({
          error: 'OPENAI_API_KEY is not set on the auth server',
        });
      }

      const sessionRes = await fetch('https://api.openai.com/v1/realtime/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-realtime-preview',
        }),
      });

      if (!sessionRes.ok) {
        const errText = await sessionRes.text();
        return res.status(sessionRes.status).json({ error: errText });
      }

      const session = await sessionRes.json();
      const token =
        session.client_secret?.value ?? session.client_secret ?? session.id;
      return res.json({ token, provider: 'openai', expiresIn: 60 });
    }

    if (provider === 'gemini') {
      const key = process.env.GEMINI_API_KEY;
      if (!key) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY is not set on the auth server',
        });
      }
      return res.json({ token: key, provider: 'gemini', note: 'dev-proxy' });
    }

    if (provider === 'deepgram') {
      const key = process.env.DEEPGRAM_API_KEY;
      if (!key) {
        return res.status(500).json({
          error: 'DEEPGRAM_API_KEY is not set on the auth server',
        });
      }
      // Deepgram uses API keys directly; return for dev proxy pattern
      return res.json({ token: key, provider: 'deepgram', note: 'dev-proxy' });
    }

    return res.status(400).json({ error: `Unknown provider: ${provider}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Token error';
    res.status(500).json({ error: message });
  }
});

app.listen(port, () => {
  console.log(`RT Dubber auth server listening on http://localhost:${port}`);
});
