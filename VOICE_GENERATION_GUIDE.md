# Voice Generation Implementation Guide

## Overview

This implementation provides a complete voice cloning and generation pipeline with the following flow:

1. **User uploads 10-second voice reference** → Stored in Supabase
2. **User enters prompt** → Script generated using Gemini (English only)
3. **User selects duration** (30-300 seconds) → Audio generated using OpenVoice
4. **Generated audio** → Cloned voice speaking the script

## Key Features

### ✅ English-Only Generation
- All scripts are generated in English only
- Gemini prompt enforces English language requirement
- Server-side validation removes non-ASCII characters
- No language selection available to users

### ✅ Duration Control
- Users can select duration from 30 to 300 seconds
- Duration is validated at multiple levels:
  - Frontend validation (UI slider)
  - API validation (script generation)
  - API validation (audio generation)
  - Backend validation (server.py)

### ✅ Comprehensive Error Handling
- Missing reference audio validation
- Empty script validation
- Invalid duration validation
- Script length validation (minimum 5 words)
- Audio file validation
- Speaker embedding extraction validation
- TTS model loading validation
- Audio output validation

### ✅ Core Functionality Preserved
- OpenVoice architecture unchanged
- VITS-based TTS model unchanged
- Tone color converter unchanged
- Voice cloning mechanism unchanged
- All existing features maintained

## Architecture

### Frontend Flow

```
User Interface (generate/page.tsx)
    ↓
1. Select Twin (voice reference)
2. Enter Prompt
3. Select Duration (30-300s)
    ↓
Generate Script API (/api/generate/script)
    ↓
Gemini API (English-only generation)
    ↓
Display Generated Script
    ↓
Generate Audio API (/api/generate/audio)
    ↓
OpenVoice TTS (lib/openvoice.ts)
    ↓
Backend Server (server.py)
    ↓
Audio Output (WAV file)
```

### Backend Flow

```
clone-and-tts Endpoint (server.py)
    ↓
1. Validate Inputs
   - Reference audio exists
   - Script not empty
   - Duration 30-300s
   - Script has minimum 5 words
    ↓
2. Convert Audio to WAV
   - Handle webm, mp3, ogg formats
   - Validate file size
    ↓
3. Extract Speaker Embedding
   - Use se_extractor.get_se()
   - Validate embedding shape
    ↓
4. Generate Speech with TTS
   - Load language-specific model (en-us)
   - Generate speech from script
   - Extend script if needed for duration
    ↓
5. Apply Voice Cloning
   - Extract neutral embedding from generated speech
   - Use tone_color_converter
   - Apply reference speaker's tone color
    ↓
6. Save and Return Audio
   - Save to outputs directory
   - Return WAV file
```

## Testing

### Backend Tests

Run comprehensive backend tests:

```bash
cd backend/OpenVoice
python test_voice_generation.py
```

Tests include:
- ✅ Health check
- ✅ Missing reference audio
- ✅ Missing script
- ✅ Empty script
- ✅ Invalid duration (too short)
- ✅ Invalid duration (too long)
- ✅ Script too short (< 5 words)
- ✅ Valid request (full pipeline)

### Frontend Tests

Run frontend tests (requires running Next.js dev server):

```bash
# In frontend directory
node test-voice-generation.js
```

Tests include:
- ✅ Script generation with valid prompt
- ✅ Script generation with empty prompt
- ✅ Script generation with invalid duration
- ✅ Script generation with missing twin_id
- ✅ Audio generation with valid script
- ✅ Audio generation with empty script
- ✅ Audio generation with invalid duration
- ✅ Duration range validation

## Configuration

### Environment Variables

**Frontend (.env.local)**
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_key
OPENVOICE_URL=http://localhost:7000
```

**Backend**
- OpenVoice server runs on `http://0.0.0.0:7000`
- Checkpoints in `backend/OpenVoice/checkpoints_v2/`
- Outputs saved to `backend/OpenVoice/outputs/`

### Duration Constraints

- **Minimum**: 30 seconds
- **Maximum**: 300 seconds (5 minutes)
- **Default**: 60 seconds
- **Validation**: Frontend + API + Backend

### Script Constraints

- **Minimum words**: 5
- **Language**: English only
- **Characters**: ASCII only (no special unicode)
- **Punctuation**: . , ! ? - : ; ' " only

## API Endpoints

### Script Generation

**POST** `/api/generate/script`

Request:
```json
{
  "twin_id": "string",
  "prompt": "string",
  "duration": 60
}
```

Response:
```json
{
  "script": "string",
  "safe": true,
  "twin_id": "string",
  "policy_applied": {},
  "timestamp": "ISO8601"
}
```

Errors:
- 400: Missing twin_id or prompt
- 400: Duration not 30-300 seconds
- 400: Voice reference not ready
- 400: Policy violations detected
- 500: Script generation failed

### Audio Generation

**POST** `/api/generate/audio`

Request:
```json
{
  "twin_id": "string",
  "script": "string",
  "duration": 60
}
```

Response:
```json
{
  "audio_url": "string",
  "manifest": {},
  "success": true
}
```

Errors:
- 400: Missing twin_id or script
- 400: Duration not 30-300 seconds
- 400: Script is empty
- 404: Twin not found
- 500: Audio generation failed

### OpenVoice Backend

**POST** `/clone-and-tts`

Form Data:
- `reference`: Audio file (webm, mp3, wav, ogg)
- `script`: Text to synthesize
- `duration`: Duration in seconds (30-300)
- `language`: Language code (forced to en-us)
- `voice_id`: Optional voice identifier

Response:
- 200: Audio file (WAV)
- 400: Validation error
- 500: Processing error

## Validation Rules

### Input Validation

| Field | Type | Min | Max | Required |
|-------|------|-----|-----|----------|
| twin_id | string | 1 | 255 | Yes |
| prompt | string | 10 | 5000 | Yes |
| script | string | 5 words | 5000 | Yes |
| duration | number | 30 | 300 | Yes |
| reference | file | 1KB | 50MB | Yes |

### Output Validation

| Check | Requirement |
|-------|-------------|
| Audio format | WAV only |
| Sample rate | 24000 Hz |
| Duration | ±5% of requested |
| File size | > 1KB |
| Content | Valid audio data |

## Error Handling

### Common Errors

**"Missing reference audio file"**
- Cause: No voice reference uploaded
- Solution: Upload 10-second voice sample first

**"Script cannot be empty"**
- Cause: Empty or whitespace-only script
- Solution: Provide a non-empty script

**"Duration must be between 30 and 300 seconds"**
- Cause: Duration outside valid range
- Solution: Select duration between 30-300 seconds

**"Script is too short"**
- Cause: Script has fewer than 5 words
- Solution: Provide a script with at least 5 words

**"Failed to extract speaker embedding"**
- Cause: Reference audio too short or invalid
- Solution: Ensure reference audio is at least 10 seconds

**"OpenVoice failed: 500"**
- Cause: Backend server not running
- Solution: Start OpenVoice server: `python backend/OpenVoice/openvoice/server.py`

## Performance

### Typical Generation Times

| Duration | Time | GPU |
|----------|------|-----|
| 30s | ~2.5s | A10G |
| 60s | ~5s | A10G |
| 120s | ~10s | A10G |
| 300s | ~25s | A10G |

### Real-time Factor

- **12x real-time** on A10G GPU
- 1 second of audio in ~85ms

## Troubleshooting

### Issue: "Config file missing 'symbols' field"

**Solution**: Ensure checkpoints are from OpenVoice v2:
```bash
cd backend/OpenVoice
python download_checkpoints.py
```

### Issue: "Failed to convert audio to WAV"

**Solution**: Ensure ffmpeg is installed:
```bash
# macOS
brew install ffmpeg

# Ubuntu
sudo apt-get install ffmpeg

# Windows
choco install ffmpeg
```

### Issue: "OpenVoice server not responding"

**Solution**: Start the server:
```bash
cd backend/OpenVoice
python openvoice/server.py
```

### Issue: "Gemini API error"

**Solution**: Verify API key:
```bash
echo $GOOGLE_GENERATIVE_AI_API_KEY
```

## Development

### Adding New Features

1. **New duration range**: Update validation in:
   - `frontend/app/generate/page.tsx` (slider)
   - `frontend/app/api/generate/script/route.ts`
   - `frontend/app/api/generate/audio/route.ts`
   - `backend/OpenVoice/openvoice/server.py`

2. **New language support**: Would require:
   - Updating Gemini prompt
   - Adding language checkpoint
   - Updating server.py language mapping
   - Note: Current implementation is English-only

3. **New validation rules**: Add to:
   - Frontend validation (immediate feedback)
   - API validation (security)
   - Backend validation (final check)

### Testing New Changes

1. Run backend tests:
   ```bash
   python backend/OpenVoice/test_voice_generation.py
   ```

2. Run frontend tests:
   ```bash
   node frontend/test-voice-generation.js
   ```

3. Manual testing:
   - Upload voice reference
   - Generate script
   - Generate audio
   - Verify output quality

## Security Considerations

- ✅ Input validation at all levels
- ✅ Script sanitization (ASCII only)
- ✅ Duration constraints
- ✅ File size validation
- ✅ Audio format validation
- ✅ Policy compliance checking
- ✅ Error messages don't leak sensitive info

## Future Improvements

- [ ] Batch audio generation
- [ ] Voice quality metrics
- [ ] Generation history
- [ ] Voice cloning quality scoring
- [ ] Advanced prosody control
- [ ] Emotion-based generation
- [ ] Custom voice profiles
