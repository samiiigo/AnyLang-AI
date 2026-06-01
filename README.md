# AnyLang-AI (RT Dubber)

**AnyLang-AI** is the Chrome extension for **RT Dubber (RTD)** — real-time tab audio capture, transcription, translation, and live subtitles.

Instantly translates audio on the active browser tab into your language (RTD Phase 1 MVP).

Built with [WXT](https://wxt.dev), React 19, TypeScript, and Tailwind CSS v4.

## Features (Phase 1)

- **Tab audio capture** with **speaker reroute** — you still hear the tab while processing (RTD §4.2)
- **Gemini 3.1 Flash Live Preview** — default pipeline; speech-to-speech over Live API WebSocket
- **Streaming PCM** at 16 kHz with **VAD** (silence suppression)
- **Cascaded fallback** — Deepgram STT → DeepL → browser TTS
- **Side panel** + **on-page subtitle overlay**
- **Privacy consent** before capture (RTD §7.1)
- **Auth backend** for ephemeral API tokens (RTD §5.5) — keys never required in production builds

## Development

```bash
pnpm install
pnpm dev
```

**Load the built extension folder** in `chrome://extensions` → “Load unpacked”:

| Mode | Folder |
|------|--------|
| Development (`pnpm dev`) | `.output/chrome-mv3-dev` |
| Production (`pnpm build`) | `.output/chrome-mv3` |

Do **not** select the repo root (`AnyLang-AI/`). That directory is source only; Chrome needs the WXT output above. `config/manifest.json` is merged at build time, not loaded directly by the browser.

Optional auth server:

```bash
cp server/.env.example .env
pnpm dev:server
```

Set Options → Auth backend URL → `http://localhost:8787` and enable ephemeral tokens.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Extension dev server + HMR |
| `pnpm dev:server` | RT Dubber auth backend |
| `pnpm build` | Production extension build |
| `pnpm test` | Vitest unit tests |

## Project layout

```
src/entrypoints/   background, offscreen, popup, sidepanel, options, content
src/lib/audio/     capture, VAD, PCM, playout scheduler
src/lib/pipeline/  Gemini Live + cascaded STT → translate
server/            ephemeral token API
docs/RTD_ROADMAP.md
```

Full RTD vision: see `d:\PROJECTS\RT Dubber\docs\` (architecture, APIs, roadmap).

## Gemini Live setup

1. Enable **Cloud mode** and select **Gemini 3.1 Flash Live** in Options.
2. Add a [Google AI Studio](https://aistudio.google.com/apikey) API key (or use `pnpm dev:server` with `GEMINI_API_KEY` + ephemeral tokens).
3. Set source/target languages and voice (Puck, Kore, etc.).
4. Start translation on a tab with audio — dubbed speech plays from Gemini; subtitles appear in the side panel and on the page.

## License

MIT
