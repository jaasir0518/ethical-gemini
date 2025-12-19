# Quick Test Commands

## Prerequisites

Ensure these are running:
1. OpenVoice backend: `python backend/OpenVoice/openvoice/server.py`
2. Next.js frontend: `npm run dev` (in frontend directory)
3. Supabase (local or cloud)

## Backend Tests

### Run All Backend Tests
```bash
cd backend/OpenVoice
python test_voice_generation.py
```

### Expected Results
```
✅ PASS: Health Check
✅ PASS: Missing Reference Audio
✅ PASS: Missing Script
✅ PASS: Empty Script
✅ PASS: Invalid Duration (Too Short)
✅ PASS: Invalid Duration (Too Long)
✅ PASS: Script Too Short
✅ PASS: Valid Request (Basic Functionality)

Total: 8/8 tests passed
🎉 All tests passed!
```

## Frontend Tests

### Run All Frontend Tests
```bash
cd frontend
node test-voice-generation.js
```

### Expected Results
```
✅ PASS: Script Generation (Valid)
✅ PASS: Script Generation (Empty Prompt)
✅ PASS: Script Generation (Invalid Duration)
✅ PASS: Script Generation (Missing Twin ID)
✅ PASS: Audio Generation (Valid)
✅ PASS: Audio Generation (Empty Script)
✅ PASS: Audio Generation (Invalid Duration)
✅ PASS: Duration Range Validation

Total: 8/8 tests passed
🎉 All tests passed!
```

## Manual Testing

### Test 1: Complete Flow
1. Go to http://localhost:3000/generate
2. Select a voice twin (or create one first)
3. Enter prompt: "Create a greeting for my YouTube video"
4. Select duration: 60 seconds
5. Click "Generate Script with Gemini"
6. Verify script is in English
7. Click "Generate Audio with Cloned Voice"
8. Verify audio plays and duration is ~60 seconds
9. Download audio

### Test 2: Duration Validation
1. Try duration < 30 seconds → Should show error
2. Try duration > 300 seconds → Should show error
3. Try valid durations: 30, 60, 120, 300 → Should work

### Test 3: Script Validation
1. Try empty prompt → Should show error
2. Try very short prompt (< 10 chars) → Should show error
3. Try valid prompt → Should generate script

### Test 4: Error Handling
1. Try without selecting twin → Should show error
2. Try without uploading voice reference → Should show error
3. Try with invalid audio file → Should show error

## Validation Checklist

### English-Only Generation
- [ ] Generated scripts are in English
- [ ] No other languages appear
- [ ] Special characters are removed
- [ ] Only ASCII characters in final script

### Duration Control
- [ ] Slider works 30-300 seconds
- [ ] Duration displayed correctly
- [ ] Generated audio matches duration (±5%)
- [ ] Invalid durations rejected

### Error Handling
- [ ] Missing reference shows error
- [ ] Empty script shows error
- [ ] Invalid duration shows error
- [ ] Short script shows error
- [ ] All errors have clear messages

### Core Functionality
- [ ] Voice cloning works
- [ ] Audio quality is good
- [ ] Script generation works
- [ ] Audio download works
- [ ] Audio playback works

## Debugging

### Check Backend Logs
```bash
# Terminal where server.py is running
# Look for:
# - ✅ Tone color converter loaded
# - ✅ SE extractor module ready
# - ✅ Audio generated successfully
```

### Check Frontend Logs
```bash
# Browser console (F12)
# Look for:
# - 🎤 Downloading reference audio
# - 🎙️ Calling OpenVoice clone-and-tts
# - ✅ Audio generated successfully
```

### Check API Responses
```bash
# In browser Network tab:
# POST /api/generate/script → 200 OK with script
# POST /api/generate/audio → 200 OK with audio_url
```

## Common Issues

### Issue: "OpenVoice failed: 500"
```bash
# Solution: Start backend server
cd backend/OpenVoice
python openvoice/server.py
```

### Issue: "Gemini API error"
```bash
# Solution: Check API key
echo $GOOGLE_GENERATIVE_AI_API_KEY
# Should output your API key
```

### Issue: "Failed to extract speaker embedding"
```bash
# Solution: Use longer reference audio (10+ seconds)
# Or check audio format (WAV, MP3, OGG, WebM)
```

### Issue: "Config file missing 'symbols' field"
```bash
# Solution: Download correct checkpoints
cd backend/OpenVoice
python download_checkpoints.py
```

## Performance Testing

### Measure Generation Time
```bash
# Backend test includes timing
python backend/OpenVoice/test_voice_generation.py

# Look for:
# - 30s audio: ~2.5 seconds
# - 60s audio: ~5 seconds
# - 120s audio: ~10 seconds
# - 300s audio: ~25 seconds
```

## Cleanup

### Remove Test Files
```bash
# Backend
rm -rf backend/OpenVoice/outputs/*
rm -rf backend/OpenVoice/temp_audio/*
rm -rf backend/OpenVoice/processed/*

# Frontend
rm -rf frontend/.next
```

### Reset Database
```bash
# If using Supabase, delete test records:
# - twins table: delete test twins
# - generations table: delete test generations
```

## Success Criteria

All tests pass when:
- ✅ Backend tests: 8/8 passed
- ✅ Frontend tests: 8/8 passed
- ✅ Manual testing: All flows work
- ✅ Error handling: All errors caught
- ✅ Duration: Audio matches selected duration
- ✅ Language: All scripts in English
- ✅ Quality: Audio sounds good

## Deployment Checklist

Before deploying to production:
- [ ] All backend tests pass
- [ ] All frontend tests pass
- [ ] Manual testing complete
- [ ] Error messages reviewed
- [ ] Performance acceptable
- [ ] Security validated
- [ ] Documentation updated
- [ ] Logs reviewed
- [ ] Backup created
- [ ] Rollback plan ready
