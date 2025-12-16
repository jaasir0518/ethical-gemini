# OpenVoice Integration - Complete Reference

## Overview

This document provides a complete reference for the OpenVoice integration in the Ethical Gemini application.

**Status:** ✅ OpenVoice server running on `http://localhost:7000`

## What is OpenVoice?

OpenVoice is an open-source voice cloning and text-to-speech synthesis engine that:
- Clones voices from reference audio
- Generates speech in multiple languages
- Runs locally (no API keys required)
- Supports CPU and GPU acceleration
- Stores voices for reuse

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    User Application                          │
│                   (Next.js Frontend)                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   Backend API Routes                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ POST /api/generate/audio                             │   │
│  │ - Receives: twin_id, script                          │   │
│  │ - Downloads reference audio from Supabase            │   │
│  │ - Calls OpenVoice /clone-and-tts                     │   │
│  │ - Uploads generated audio to Supabase                │   │
│  │ - Returns: audio_url, manifest                       │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   OpenVoice Server                           │
│                  (http://localhost:7000)                     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ POST /clone-and-tts                                  │   │
│  │ - Input: reference.wav, script, language, voice_id   │   │
│  │ - Process: Clone voice + Synthesize speech           │   │
│  │ - Output: generated_audio.wav                        │   │
│  │ - Storage: checkpoints_v2/custom_voices/{voice_id}/ │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Voice Recording & Storage

```
User Records Voice
        ↓
Browser Records Audio (WebM)
        ↓
POST /api/twins/[id]/reference
        ↓
Backend Receives FormData
        ↓
Upload to Supabase Storage
        ↓
Save URL in twins.reference_audio_url
```

### 2. Script Generation

```
User Enters Prompt
        ↓
POST /api/generate/script
        ↓
Backend Calls Gemini API
        ↓
Gemini Generates Script
        ↓
Safety Check (Policy Compliance)
        ↓
Return Script to User
```

### 3. Audio Generation

```
User Clicks "Generate Audio"
        ↓
POST /api/generate/audio
        ↓
Backend Downloads Reference Audio from Supabase
        ↓
Create FormData with reference + script
        ↓
POST to OpenVoice /clone-and-tts
        ↓
OpenVoice Clones Voice + Synthesizes Speech
        ↓
OpenVoice Returns WAV Audio
        ↓
Backend Uploads to Supabase Storage
        ↓
Create Manifest (hashes + metadata)
        ↓
Return audio_url + manifest to User
```

## API Reference

### OpenVoice Endpoints

#### Health Check
```
GET /health

Response:
{
  "status": "ok",
  "device": "cpu",
  "models_loaded": true
}
```

#### Clone & TTS (Main Endpoint)
```
POST /clone-and-tts

Form Data:
- reference: File (WAV audio)
- script: String (text to synthesize)
- language: String (optional, default: en-us)
- voice_id: String (optional, for storage)

Response: Audio file (WAV format)
```

#### Supported Languages
```
GET /supported-languages

Response:
{
  "languages": [
    "en-us", "en-au", "en-br", "en-india", "en-newest", "en-default",
    "es", "fr", "jp", "kr", "zh"
  ]
}
```

#### Stored Voices
```
GET /stored-voices

Response:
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

#### Retrieve Voice
```
GET /stored-voices/<voice_id>

Response: Audio file (WAV format)
```

### Backend API Endpoints

#### Upload Reference Audio
```
POST /api/twins/[id]/reference

Form Data:
- audio: File (WAV/WebM audio)

Response:
{
  "success": true,
  "reference_audio_url": "https://supabase.../reference/twin_001.webm"
}
```

#### Generate Script
```
POST /api/generate/script

Body:
{
  "twin_id": "uuid",
  "prompt": "Generate a greeting script"
}

Response:
{
  "script": "Hello everyone! This is my AI voice twin...",
  "safe": true,
  "twin_id": "uuid",
  "policy_applied": { "allow_ads": true, ... },
  "timestamp": "2025-12-11T10:30:00Z"
}
```

#### Generate Audio
```
POST /api/generate/audio

Body:
{
  "twin_id": "uuid",
  "script": "Hello, this is my cloned voice"
}

Response:
{
  "audio_url": "https://supabase.../audio/twin_001-1702300200000.wav",
  "manifest": {
    "audio_hash": "sha256_hash",
    "twin_id": "uuid",
    "script_hash": "sha256_hash",
    "timestamp": "2025-12-11T10:30:00Z",
    "policy_version": 1
  },
  "success": true
}
```

## Implementation Details

### lib/openvoice.ts

Three main functions:

#### 1. openvoiceTTS()
```typescript
async function openvoiceTTS(params: {
  script: string;
  referenceUrl: string;
  twinId?: string;
  language?: string;
}): Promise<Buffer>
```

**Process:**
1. Download reference audio from Supabase URL
2. Create FormData with reference + script
3. POST to OpenVoice /clone-and-tts
4. Return audio buffer

**Error Handling:**
- Validates reference audio URL
- Checks OpenVoice response status
- Logs detailed error messages

#### 2. checkOpenVoiceHealth()
```typescript
async function checkOpenVoiceHealth(): Promise<boolean>
```

**Process:**
1. GET /health from OpenVoice
2. Check response status
3. Return true if status === "ok"

**Use Cases:**
- Startup verification
- Health checks
- Fallback detection

#### 3. getSupportedLanguages()
```typescript
async function getSupportedLanguages(): Promise<string[]>
```

**Process:**
1. GET /supported-languages from OpenVoice
2. Extract language array
3. Return with fallback to ['en-us']

**Use Cases:**
- UI language selection
- Validation
- Documentation

### app/api/generate/audio/route.ts

**Process:**
1. Validate twin_id and script
2. Fetch twin from database
3. Check reference_audio_url exists
4. Call openvoiceTTS()
5. Compute audio hash (SHA256)
6. Upload to Supabase Storage
7. Create manifest with hashes
8. Save generation record
9. Return audio_url + manifest

**Error Handling:**
- Twin not found → 404
- Reference not ready → 400
- OpenVoice error → 500
- Storage error → 500

## Voice Storage

When you provide a `voice_id` in the request:

```
OpenVoice Server
└── checkpoints_v2/
    └── custom_voices/
        └── {voice_id}/
            ├── reference_{audio_name}.wav
            └── generated_{uuid}.wav
```

**Example:**
```
checkpoints_v2/custom_voices/twin_001/
├── reference_recording.wav
├── generated_abc123.wav
└── generated_def456.wav
```

## Supported Languages

OpenVoice supports 11 languages:

| Code | Language |
|------|----------|
| en-us | English (US) |
| en-au | English (Australian) |
| en-br | English (Brazilian) |
| en-india | English (Indian) |
| en-newest | English (Newest) |
| en-default | English (Default) |
| es | Spanish |
| fr | French |
| jp | Japanese |
| kr | Korean |
| zh | Chinese |

## Performance Characteristics

### CPU Mode (Current)
- Device: CPU
- Speed: ~5-10 seconds per 30-second audio
- Memory: ~2-4 GB
- Suitable for: Development, testing

### GPU Mode (Production)
- Device: CUDA GPU
- Speed: ~1-2 seconds per 30-second audio
- Memory: ~4-8 GB VRAM
- Suitable for: Production deployment

### Audio Quality
- Format: WAV (16-bit, 22050 Hz)
- Bitrate: 352 kbps
- Quality: High fidelity voice cloning

## Error Handling

### Common Errors

#### 1. OpenVoice Server Not Running
```
Error: Failed to fetch http://localhost:7000/clone-and-tts
```

**Solution:**
- Start OpenVoice server
- Check port 7000 is available
- Verify OPENVOICE_URL in .env.local

#### 2. Invalid Reference Audio
```
Error: OpenVoice failed: 400
```

**Solution:**
- Ensure audio is WAV format
- Check audio file is not corrupted
- Verify audio duration > 1 second

#### 3. Script Too Long
```
Error: OpenVoice failed: 413
```

**Solution:**
- Reduce script length
- Split into multiple requests
- Keep under 500 words

#### 4. Unsupported Language
```
Error: OpenVoice failed: 422
```

**Solution:**
- Use supported language code
- Check getSupportedLanguages()
- Default to 'en-us'

## Testing

### Test OpenVoice Server
```bash
node test-openvoice.js
```

Tests:
- Health check
- Supported languages
- Stored voices

### Test Backend Integration
```bash
node test-apis-v2.js
```

Tests:
- Twin keys generation
- Script generation
- Audio generation
- Verification

## Monitoring

### Health Checks
```bash
# Check server status
curl http://localhost:7000/health

# Check stored voices
curl http://localhost:7000/stored-voices

# Check supported languages
curl http://localhost:7000/supported-languages
```

### Logs
```bash
# Backend logs (Next.js)
npm run dev

# OpenVoice logs (Python)
python server.py
```

## Troubleshooting Guide

### Issue: Audio Generation Hangs
**Cause:** OpenVoice processing taking too long
**Solution:** 
- Check CPU usage
- Reduce script length
- Restart OpenVoice server

### Issue: Poor Audio Quality
**Cause:** Low-quality reference audio
**Solution:**
- Re-record reference with better microphone
- Ensure quiet environment
- Use clear pronunciation

### Issue: Voice Doesn't Sound Like Reference
**Cause:** Reference audio too short or unclear
**Solution:**
- Record longer reference samples
- Speak clearly and naturally
- Avoid background noise

### Issue: Memory Leak
**Cause:** Long-running server
**Solution:**
- Restart OpenVoice server periodically
- Monitor memory usage
- Use production WSGI server

## Production Deployment

### Replace Flask with Gunicorn
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:7000 openvoice.server:app
```

### Enable GPU
```bash
# Install CUDA and cuDNN
# OpenVoice will auto-detect and use GPU
```

### Docker Deployment
```dockerfile
FROM python:3.10
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:7000", "openvoice.server:app"]
```

## Security Considerations

### API Security
- OpenVoice runs locally (no external API calls)
- No authentication required (local only)
- Firewall should block external access

### Data Security
- Reference audio stored in Supabase (encrypted)
- Generated audio stored in Supabase (encrypted)
- Voices stored locally in checkpoints_v2/

### Privacy
- No audio sent to external services
- All processing local
- User controls data retention

## References

- OpenVoice GitHub: https://github.com/myshell-ai/OpenVoice
- OpenVoice Paper: https://arxiv.org/abs/2312.06813
- Gemini API: https://ai.google.dev
- Supabase: https://supabase.com

## Support

For issues or questions:
1. Check this document
2. Check SETUP.md
3. Check QUICKSTART.md
4. Check GitHub issues
5. Check OpenVoice documentation
