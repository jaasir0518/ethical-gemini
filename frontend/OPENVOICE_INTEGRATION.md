# OpenVoice Integration Guide

## Overview

This project uses OpenVoice for voice cloning and text-to-speech synthesis. OpenVoice runs locally on `http://localhost:7000` and provides a single `/clone-and-tts` endpoint that combines voice cloning with speech synthesis.

## Server Status

✅ OpenVoice server is running on `http://localhost:7000`

### Startup Output
```
✅ Tone color converter loaded
✅ SE extractor module ready
🚀 Starting OpenVoice Server on http://0.0.0.0:7000
```

## API Endpoints

### 1. Health Check
**GET** `/health`

Check server status and model availability.

```bash
curl http://localhost:7000/health
```

Response:
```json
{
  "status": "ok",
  "device": "cpu",
  "models_loaded": true
}
```

### 2. Clone & TTS (Main Endpoint)
**POST** `/clone-and-tts`

Clone voice from reference audio and generate speech.

**Form Data:**
- `reference` (file): WAV audio file for voice cloning
- `script` (text): Text to synthesize
- `language` (text, optional): Language code (default: en-us)
- `voice_id` (text, optional): Unique ID to store voice in checkpoints_v2

**Response:** Audio file (WAV format)

```bash
curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@reference_audio.wav" \
  -F "script=Hello, this is my cloned voice" \
  -F "language=en-us" \
  -F "voice_id=my_twin_001"
```

### 3. Supported Languages
**GET** `/supported-languages`

List all available language models.

```bash
curl http://localhost:7000/supported-languages
```

Response:
```json
{
  "languages": [
    "en-us", "en-au", "en-br", "en-india", "en-newest", "en-default",
    "es", "fr", "jp", "kr", "zh"
  ]
}
```

### 4. List Stored Voices
**GET** `/stored-voices`

List all custom voices stored in `checkpoints_v2/custom_voices/`.

```bash
curl http://localhost:7000/stored-voices
```

Response:
```json
{
  "voices": [
    {
      "voice_id": "twin_001",
      "file_count": 2,
      "files": ["reference_audio.wav", "generated_12345.wav"]
    }
  ]
}
```

### 5. Retrieve Stored Voice
**GET** `/stored-voices/<voice_id>`

Retrieve reference audio for a specific voice.

```bash
curl http://localhost:7000/stored-voices/twin_001 -o reference.wav
```

Returns: Audio file (WAV format)

## Voice Storage

When you provide a `voice_id` in the `/clone-and-tts` request:

1. **Reference voice** is stored at:
   ```
   checkpoints_v2/custom_voices/{voice_id}/reference_{audio_name}.wav
   ```

2. **Generated audio** is stored at:
   ```
   checkpoints_v2/custom_voices/{voice_id}/generated_{uuid}.wav
   ```

## Backend Integration

### lib/openvoice.ts

The main integration file provides three functions:

#### 1. openvoiceTTS()
Generates audio by cloning voice and synthesizing speech.

```typescript
const audioBuffer = await openvoiceTTS({
  script: "Hello, this is my voice",
  referenceUrl: "https://supabase.../reference.wav",
  twinId: "twin_001",
  language: "en-us"
});
```

**Parameters:**
- `script` (string): Text to synthesize
- `referenceUrl` (string): URL to reference audio
- `twinId` (string, optional): Twin ID for voice storage
- `language` (string, optional): Language code (default: en-us)

**Returns:** Buffer containing WAV audio

#### 2. checkOpenVoiceHealth()
Verifies the OpenVoice server is running and ready.

```typescript
const isHealthy = await checkOpenVoiceHealth();
```

**Returns:** boolean

#### 3. getSupportedLanguages()
Retrieves list of supported languages.

```typescript
const languages = await getSupportedLanguages();
```

**Returns:** string[] of language codes

### API Routes

#### POST /api/twins/[id]/reference
Upload reference audio for a twin.

```typescript
const formData = new FormData();
formData.append('audio', audioFile);

const response = await fetch(`/api/twins/${twinId}/reference`, {
  method: 'POST',
  body: formData
});
```

**Response:**
```json
{
  "success": true,
  "reference_audio_url": "https://supabase.../reference/twin_001.webm"
}
```

#### POST /api/generate/script
Generate script using Gemini.

```typescript
const response = await fetch('/api/generate/script', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    twin_id: "twin_001",
    prompt: "Generate a greeting script"
  })
});
```

**Response:**
```json
{
  "script": "Hello everyone! This is my AI voice twin...",
  "safe": true,
  "twin_id": "twin_001",
  "policy_applied": { "allow_ads": true, ... },
  "timestamp": "2025-12-11T10:30:00Z"
}
```

#### POST /api/generate/audio
Generate audio using OpenVoice.

```typescript
const response = await fetch('/api/generate/audio', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    twin_id: "twin_001",
    script: "Hello, this is my cloned voice"
  })
});
```

**Response:**
```json
{
  "audio_url": "https://supabase.../audio/twin_001-1702300200000.wav",
  "manifest": {
    "audio_hash": "sha256_hash_here",
    "twin_id": "twin_001",
    "script_hash": "sha256_hash_here",
    "timestamp": "2025-12-11T10:30:00Z",
    "policy_version": 1
  },
  "success": true
}
```

## User Flow

### Step 1: Sign Up / Login
User creates account or logs in.

### Step 2: Create Twin
User creates a new AI voice twin and sets consent policies:
- Allow ads
- Allow politics
- Allow explainers
- Allow financial advice

### Step 3: Upload Reference Audio
User records and uploads reference audio (WAV format).

**Flow:**
1. User records voice samples
2. Audio uploaded to `/api/twins/[id]/reference`
3. Stored in Supabase at `audio/reference/{twin_id}.webm`
4. URL saved in twins table

### Step 4: Generate Script
User provides a prompt, Gemini generates script.

**Flow:**
1. User enters prompt
2. POST to `/api/generate/script`
3. Gemini generates script respecting policies
4. Safety check verifies compliance
5. Script returned to user

### Step 5: Generate Audio
User generates audio using OpenVoice.

**Flow:**
1. User clicks "Generate Audio"
2. POST to `/api/generate/audio` with script
3. Backend downloads reference audio from Supabase
4. OpenVoice clones voice and synthesizes speech
5. Audio stored in Supabase at `audio/{twin_id}-{timestamp}.wav`
6. Manifest created with hashes
7. Audio URL and manifest returned

### Step 6: Verification
Third parties can verify audio authenticity.

**Flow:**
1. Third party has audio + manifest + signature
2. POST to `/api/verify` with manifest and signature
3. Backend verifies Ed25519 signature
4. Returns creator info if valid

## Environment Variables

```env
# OpenVoice Server
OPENVOICE_URL=http://localhost:7000

# Google Gemini
GOOGLE_GENERATIVE_AI_API_KEY=your-key-here

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

## Testing

### Test OpenVoice Server

```bash
node test-openvoice.js
```

Tests:
- ✓ Health Check
- ✓ Supported Languages
- ✓ Stored Voices

### Test Backend APIs

```bash
node test-apis-v2.js
```

Tests:
- ✓ Twin Keys API
- ✓ Generate Script API
- ✓ Verify API
- ✗ Generate Audio (expected - requires reference audio)

## Troubleshooting

### OpenVoice Server Not Responding

**Error:** `Failed to fetch http://localhost:7000/health`

**Solution:**
1. Verify OpenVoice server is running
2. Check `OPENVOICE_URL` in `.env.local`
3. Ensure port 7000 is not blocked by firewall

### Failed to Fetch Reference Audio

**Error:** `Failed to fetch reference audio: 404`

**Solution:**
1. Verify reference audio is uploaded to Supabase
2. Check audio file format (WAV preferred)
3. Ensure Supabase storage bucket is public
4. Verify URL is accessible

### OpenVoice Failed: 500

**Error:** `OpenVoice failed: 500`

**Solution:**
1. Check OpenVoice server logs
2. Verify reference audio is valid WAV format
3. Check script length (should be reasonable)
4. Ensure language code is supported

### Audio Hash Mismatch

**Error:** `Audio hash mismatch during verification`

**Solution:**
1. Ensure audio file wasn't modified after generation
2. Verify manifest matches the audio
3. Check signature is valid

## Performance Notes

- **Device:** Currently running on CPU
- **For Production:** Use GPU with CUDA and cuDNN
- **Audio Format:** WAV (preferred), supports other formats with ffmpeg
- **Language Support:** 11 languages available
- **Voice Storage:** Automatic in `checkpoints_v2/custom_voices/`

## Production Deployment

For production, replace Flask with a production WSGI server:

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:7000 openvoice.server:app
```

## References

- OpenVoice GitHub: https://github.com/myshell-ai/OpenVoice
- Gemini API: https://ai.google.dev
- Supabase: https://supabase.com
