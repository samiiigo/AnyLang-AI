# RT Dubber (AnyLang-AI) — Roadmap alignment

**AnyLang-AI** is the product name for **RT Dubber (RTD)**. This repo is Phase 1: Chrome Extension MVP.

## Phase 1 status (Chrome MV3)

| Milestone | RTD doc | Status |
|-----------|---------|--------|
| MV3 scaffold + permissions | §8.3 Step 1 | Done |
| Tab capture + speaker reroute | §4.2 | Done (`TabAudioCapture` + `AudioContext`) |
| Streaming PCM 16 kHz | §4.4.1 | Done (ScriptProcessor → Deepgram `linear16`) |
| VAD / silence suppression | §3.4, §7.4 | Done |
| Cascaded ASR → MT | §3.3.1 | Done (Deepgram + DeepL) |
| Side panel subtitles | §8.2.1 Month 3 | Done |
| Page overlay subtitles | §8.3 Step 4 | Done (content script) |
| TTS playout | §3.3.1 | Partial (browser `speechSynthesis`; cloud TTS later) |
| PCM playout scheduler | §6.3 | Done (`AudioPlayoutScheduler`) |
| Ephemeral auth backend | §5.5 | Done (`server/`) |
| **Gemini 3.1 Flash Live** | §5.2 | **Done** (`gemini-3.1-flash-live-preview` via Live API WSS) |
| OpenAI Realtime WebRTC | §6.1 | Planned (Phase 1b) |
| Consent / disclaimer | §7.1–7.2 | Done (popup + options) |

## Phase 2+ (not in this repo)

- Desktop: WASAPI / CoreAudio loopback (Electron/Tauri)
- Mobile: Android `AudioPlaybackCapture`, iOS ReplayKit
- Voice cloning / diarization (V2)

## Run auth server (local)

```bash
cp server/.env.example .env
# add OPENAI_API_KEY / DEEPGRAM_API_KEY
pnpm dev:server
```

Enable **Use ephemeral tokens** in extension Options with backend `http://localhost:8787`.
