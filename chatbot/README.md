# Scheme Sahayak Assistant Widget (Phase 6: Two-Way BHASHINI Voice — ASR + TTS)

A self-contained, integration-first React chatbot and two-way voice assistant widget built for the **Scheme Sahayak** platform.

## Architecture Overview

- **Standalone Demo Host (`src/App.jsx`, `src/main.jsx`, `src/styles/global.css`)**: Isolated development shell used only to preview and test the widget locally.
- **Public Entry Point (`src/index.js`)**: Exports `SchemeSahayakWidget` (default and named), UI subcomponents, voice settings & playback controls, AI conversation engine modules, hooks, and service contracts.
- **Presentation Layer (`src/components/assistant/`)**: Pure React UI components (`ChatWindow`, `ChatHeader`, `MessageList`, `ChatMessage`, `AudioPlaybackControls`, `TypingIndicator`, `MessageInput`, `SuggestedPrompts`) with all CSS scoped under `.ss-widget` / `.ss-*`.
- **Two-Way Speech Architecture (`src/services/`, `src/hooks/`, `src/voice/`)**:
  - **ASR (`bhashiniAdapter.js`, `asrAdapter.js`, `useNativeRecorder.js`)**: Reuses browser `MediaRecorder` capture (`hi`, `en`), prevents empty/unconfigured fake transcripts, and populates the controlled chat input for citizen review before `sendMessage()`.
  - **Wispr Flow (`WisprFlowGuide.jsx`)**: External system-wide dictation remains intact and feeds the same controlled input.
  - **TTS (`bhashiniTtsAdapter.js`, `useAudioPlayback.js`)**: Synthesizes assistant responses non-blockingly when `voiceResponseEnabled` is enabled, supporting both binary audio streams and JSON audio payloads (`data:` URL, base64, or HTTPS/Blob URL) without ever delaying text replies.
  - **Audio Playback & Interruption (`audioPlaybackService.js`, `AudioPlaybackControls.jsx`)**: Play, Pause, Resume, Stop, and Replay per assistant message; automatically interrupts prior playback when another message plays, when the widget closes, when conversation resets, or when spoken responses are disabled; aborts stale in-flight TTS requests and revokes `ObjectURL`s cleanly.
  - **Voice Settings (`useVoiceSettings.js`, `VoiceSettings.jsx`)**: Configurable spoken response toggle (default `false`), autoplay preference (default `false`), and independent ASR / TTS language selection (`hi`, `en`). Hinglish conversation style explicitly maps to `hi` or `en` speech models rather than inventing an unsupported BHASHINI language code.
- **Phase 5 AI Conversation Engine (`src/ai/`)**: Context-aware intent detection, consented citizen profile extraction, follow-up questions, English/Hindi/Hinglish handling, and secure Gemini backend proxy adapter (`POST /api/ai/chat`).

## Commands

```powershell
npm install
npm run dev          # Run standalone demo host
npm run test         # Run automated Vitest suite (mocked AI, MediaRecorder, ASR, TTS & Audio)
npm run lint         # Run oxlint across source files
npm run build        # Build standalone demo app (dist/)
npm run build:widget # Build reusable widget library (dist-widget/)
```

## Proposed Backend Endpoints (FastAPI Integration Contracts)

The FastAPI backend is not yet connected. The widget keeps ASR, TTS, and AI adapters cleanly unconfigured by default (no fake transcripts, no fake spoken audio, and no credentials in frontend code).

### 1. Speech-to-Text (ASR)
```http
POST /api/voice/transcribe
Content-Type: multipart/form-data
```
- **Fields**: `audio` (WebM/Ogg/MP4 Blob), `language` (`hi` | `en`), `sessionId` (optional)
- **Backend Normalization Requirements**: Validate uploaded audio, decode WebM/Ogg/MP4, convert to mono, resample to 16 kHz PCM/WAV as required by the selected BHASHINI ASR service, map `language` to server-side BHASHINI `serviceId`s, and return `{ transcript, language, provider, requestId }`.

### 2. Text-to-Speech (TTS)
```http
POST /api/voice/synthesize
Content-Type: application/json
```
- **Request**: `{ "text": "Assistant response", "language": "hi", "sessionId": "session-id" }`
- **Response**: Either binary audio stream (`audio/mpeg` / `audio/wav`) or JSON `{ "audio": "<data-uri | base64 | url>", "mimeType": "audio/mpeg", "language": "hi", "provider": "bhashini", "requestId": "..." }`, or `{ "error": { "code": "...", "message": "...", "retryable": true } }`.

### 3. AI Chat (`POST /api/ai/chat`)
- Accepts `{ conversationId, message, language, intent, profile, history }` and returns normalized `{ message, intent, language, profileUpdates, followUpQuestion, conversationState, provider, requestId }`.

### Server-Side Environment Variables (Placeholder Example Only)

```env
# FastAPI backend only (NEVER expose in frontend/Vite env vars)
GEMINI_API_KEY=your_gemini_api_key_placeholder
BHASHINI_USER_ID=your_bhashini_user_id_placeholder
BHASHINI_API_KEY=your_bhashini_ulca_api_key_placeholder
BHASHINI_INFERENCE_KEY=your_bhashini_inference_api_key_placeholder
BHASHINI_PIPELINE_ID=your_bhashini_pipeline_id_placeholder
```

## Known Limitations (Phase 6)

- **FastAPI Backend Pending**: Real BHASHINI ASR, BHASHINI TTS, and Gemini inference require deploying the FastAPI backend endpoints above.
- **No Verified Scheme Database**: Mock conversation mode does not return verified government schemes or official eligibility verdicts (reserved for Phase 7).
- **Hinglish Speech Mapping**: BHASHINI ASR/TTS uses explicit `hi` or `en` configurations; Hinglish text remains supported at the Phase 5 conversation layer.
