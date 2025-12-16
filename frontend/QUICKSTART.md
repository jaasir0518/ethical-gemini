# Quick Start Guide

Get the Ethical Gemini application running in 5 minutes.

## Prerequisites

- Node.js 18+
- Python 3.8+ (for OpenVoice server)
- Git

## Step 1: Clone & Install

```bash
git clone <repo-url>
cd ethical-gemini
npm install
```

## Step 2: Start OpenVoice Server

In a separate terminal:

```bash
# Navigate to OpenVoice directory
cd openvoice-server

# Start the server
python server.py
```

Expected output:
```
✅ Tone color converter loaded
✅ SE extractor module ready
🚀 Starting OpenVoice Server on http://0.0.0.0:7000
```

Verify it's running:
```bash
curl http://localhost:7000/health
```

## Step 3: Configure Environment

Create `.env.local`:

```env
# Get from https://ai.google.dev
GOOGLE_GENERATIVE_AI_API_KEY=your-gemini-api-key

# Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key

# OpenVoice (should already be running)
OPENVOICE_URL=http://localhost:7000
```

## Step 4: Setup Supabase

1. Create a Supabase project at https://supabase.com
2. In SQL Editor, run the schema from `SETUP.md`
3. Create a storage bucket named `audio` (set to public)

## Step 5: Start Development Server

```bash
npm run dev
```

Visit `http://localhost:3000`

## Step 6: Test Everything

In a new terminal:

```bash
# Test OpenVoice server
node test-openvoice.js

# Test backend APIs
node test-apis-v2.js
```

## User Flow

1. **Sign Up** → Create account at `/login`
2. **Create Twin** → Go to `/onboarding`, set policies
3. **Record Voice** → Go to `/record/[id]`, record 3+ samples
4. **Generate** → Go to `/generate`, create scripts and audio
5. **Download** → Download generated audio files

## Common Issues

### OpenVoice Server Not Running
```bash
# Check if server is running
curl http://localhost:7000/health

# If not, start it in a separate terminal
cd openvoice-server
python server.py
```

### Gemini API Key Invalid
- Get key from https://ai.google.dev
- Enable Gemini API in Google Cloud Console
- Paste key in `.env.local`

### Supabase Connection Failed
- Verify credentials in `.env.local`
- Check Supabase project is active
- Ensure storage bucket `audio` exists and is public

### Audio Generation Fails
- Ensure reference audio is uploaded first
- Check OpenVoice server is running
- Verify audio file is WAV format

## Next Steps

- Read `SETUP.md` for detailed configuration
- Read `OPENVOICE_INTEGRATION.md` for API details
- Check `app/` folder for UI components
- Check `lib/` folder for backend logic

## Project Structure

```
app/
├── api/              # Backend API routes
├── generate/         # Generate page
├── record/           # Recording page
├── onboarding/       # Setup page
└── dashboard/        # Dashboard

lib/
├── openvoice.ts      # OpenVoice integration
├── gemini.ts         # Gemini API integration
├── crypto.ts         # Cryptographic functions
└── supabase.ts       # Supabase client

components/
├── Player.tsx        # Audio player
└── ui/               # UI components
```

## Useful Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Run tests
node test-apis-v2.js
node test-openvoice.js

# Format code
npm run lint
```

## Support

- Check `SETUP.md` for detailed setup
- Check `OPENVOICE_INTEGRATION.md` for API docs
- Check GitHub issues for common problems
