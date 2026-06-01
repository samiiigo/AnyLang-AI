# AnyLang-AI

Instantly translates any audio on your device into your language, in real time.

Chrome extension built with [WXT](https://wxt.dev), React 19, TypeScript, and Tailwind CSS v4.

## Features

- **Tab audio capture** via `tabCapture` + offscreen document (Manifest V3)
- **Side panel** for live subtitles and transcript history
- **Hybrid pipeline**: local capture always; optional cloud STT (Deepgram) and translation (DeepL)
- **Options page** for languages, cloud toggle, and API keys (`chrome.storage.sync`)

## Development

```bash
pnpm install
pnpm dev
```

Load the unpacked extension from `.output/chrome-mv3` at `chrome://extensions` (Developer mode).

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Dev server with HMR |
| `pnpm build` | Production build |
| `pnpm zip` | Package for store upload |
| `pnpm compile` | Typecheck |
| `pnpm test` | Unit tests (Vitest) |

## Project layout

```
src/
  entrypoints/     # background, offscreen, popup, sidepanel, options
  lib/             # messaging, pipeline, storage, audio
  components/      # shared React UI
public/            # static assets
```

## Cloud providers

Enable **Cloud mode** in Options and add API keys:

- **Deepgram** — streaming speech-to-text
- **DeepL** — translation

Without cloud mode, the extension captures tab audio locally and shows capture stats; enable cloud mode for live transcription and translation.

## License

MIT
