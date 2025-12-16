# Ethical Gemini - Setup & Usage

## Prerequisites

1. **OpenVoice Server** - Running locally on `http://localhost:7000`
   - Voice cloning + TTS in one endpoint
   - No API keys required
   - Runs on CPU or GPU

2. **Google Gemini API Key** - https://ai.google.dev
   - Enable Gemini API
   - Create API key

3. **Supabase Account** - https://supabase.com
   - Create project
   - Get credentials

## Environment Setup

Create `.env.local`:
```env
GOOGLE_GENERATIVE_AI_API_KEY=your-gemini-key
OPENVOICE_URL=http://localhost:7000
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-key
```

## OpenVoice Server Setup

### Start the Server

The OpenVoice server should be running on `http://localhost:7000`. Verify it's running:

```bash
curl http://localhost:7000/health
```

Expected response:
```json
{
  "status": "ok",
  "device": "cpu",
  "models_loaded": true
}
```

### API Endpoints

- **POST** `/clone-and-tts` - Clone voice and generate speech
  - Form data: `reference` (WAV), `script` (text), `language` (optional), `voice_id` (optional)
  - Returns: Audio file (WAV)

- **GET** `/health` - Server status
- **GET** `/supported-languages` - Available language models
- **GET** `/stored-voices` - List custom voices
- **GET** `/stored-voices/<voice_id>` - Retrieve stored voice

## Database Setup

In Supabase SQL Editor, run:

```sql
CREATE TABLE twins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  name TEXT NOT NULL,
  voice_id TEXT,
  public_key TEXT,
  private_key_encrypted TEXT,
  policy JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twin_id UUID NOT NULL REFERENCES twins(id),
  prompt TEXT,
  script TEXT,
  audio_url TEXT,
  manifest JSONB,
  signature TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE twins ENABLE ROW LEVEL SECURITY;
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own twins"
  ON twins FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create twins"
  ON twins FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own twins"
  ON twins FOR UPDATE
  USING (auth.uid() = user_id);
```

Create storage bucket:
- Name: `audio`
- Set to public

## Installation

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`

## User Flow

1. **Sign Up** → `/login`
2. **Create Twin** → `/onboarding` (set policies)
3. **Record Voice** → `/record/[id]` (3+ samples)
4. **Generate Content** → `/generate` (script + audio)
5. **Share** → Download audio with signature

## Backend API Endpoints

### POST /api/twins/[id]/reference
Upload reference audio for voice cloning
- Requires: audio file (WAV/WebM), auth token
- Returns: reference_audio_url

### POST /api/generate/script
Generate script using Gemini
- Requires: twin_id, prompt, auth token
- Returns: script text, policy compliance status

### POST /api/generate/audio
Generate audio using OpenVoice
- Requires: twin_id, script, auth token
- Returns: audio_url, manifest, success status

### POST /api/verify
Verify audio authenticity
- Requires: manifest, signature, twin_id
- Returns: authorized status, creator info

### POST /api/twins/[id]/keys
Generate cryptographic keys for twin
- Requires: twin_id, auth token
- Returns: public_key, private_key_encrypted

## Troubleshooting

**"OpenVoice server not responding"**
- Verify server is running on `http://localhost:7000`
- Check `OPENVOICE_URL` in `.env.local`
- Run: `curl http://localhost:7000/health`

**"Failed to fetch reference audio"**
- Ensure reference audio is uploaded to Supabase
- Check audio file format (WAV preferred)
- Verify Supabase storage bucket is public

**"API key not valid"**
- Check Gemini API key is correct
- Verify API is enabled in Google Cloud

**"Twin not found"**
- Make sure you completed onboarding
- Check twin_id is correct

**"Voice reference not ready"**
- Upload reference audio first via `/api/twins/[id]/reference`
- Audio must be in WAV format

## Testing

### Test OpenVoice Server

```bash
node test-openvoice.js
```

Expected results:
- ✓ Health Check
- ✓ Supported Languages
- ✓ Stored Voices

### Test Backend APIs

```bash
node test-apis-v2.js
```

Expected results:
- ✓ Twin Keys API
- ✓ Generate Script API
- ✓ Verify API
- ✗ Generate Audio (expected - requires reference audio first)

## Project Structure

```
app/
├── api/
│   ├── elevenlabs/create-voice/route.ts
│   ├── generate/script/route.ts
│   ├── generate/audio/route.ts
│   ├── twins/[id]/keys/route.ts
│   └── verify/route.ts
├── onboarding/page.tsx
├── record/[id]/page.tsx
├── generate/page.tsx
└── dashboard/page.tsx

lib/
├── gemini.ts
├── elevenlabs.ts
├── crypto.ts
├── supabase.ts
└── supabase-server.ts
```

## Key Features

- ✅ Voice cloning via OpenVoice (local, no API keys)
- ✅ Script generation via Gemini
- ✅ Cryptographic signatures (Ed25519)
- ✅ Consent policy enforcement
- ✅ Verification API
- ✅ Audio storage in Supabase
- ✅ Audit logging
- ✅ Multi-language support (11 languages)
- ✅ Voice storage and retrieval

## Next Steps

1. Start OpenVoice server on `http://localhost:7000`
2. Set up all environment variables in `.env.local`
3. Create Supabase database and storage bucket
4. Run `npm run dev`
5. Test with `node test-openvoice.js` and `node test-apis-v2.js`
6. Go through creator flow: Onboarding → Record → Generate → Share

## Architecture

```
User Flow:
1. Sign up / Login
2. Create twin (set policies)
3. Upload reference audio → Stored in Supabase
4. Generate script → Gemini API
5. Generate audio → OpenVoice (clone + TTS)
6. Store audio → Supabase
7. Create manifest → Hash + metadata
8. Sign manifest → Ed25519 signature
9. Verify audio → Check signature + hashes

OpenVoice Integration:
- Reference audio (WAV) → OpenVoice /clone-and-tts
- Script (text) → OpenVoice /clone-and-tts
- Generated audio (WAV) ← OpenVoice response
- Voice stored in checkpoints_v2/custom_voices/{twin_id}/
```
