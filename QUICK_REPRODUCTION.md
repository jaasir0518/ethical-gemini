# Quick Reproduction - English Voice Generation Fix

## Minimal Setup

### 1. Start OpenVoice Server
```bash
cd backend/OpenVoice
python openvoice/server.py
```

Expected output:
```
✅ Tone color converter loaded
✅ SE extractor module ready
🚀 Starting OpenVoice Server on http://0.0.0.0:7000
```

### 2. Verify Server Health
```bash
curl http://localhost:7000/health
```

Expected response:
```json
{
  "status": "ok",
  "device": "cuda",
  "models_loaded": true
}
```

---

## Minimal Test Commands

### Test 1: Generate English Speech (First Time)
```bash
curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@test_audio.wav" \
  -F "script=Hello, this is a test of the English voice system." \
  -F "voice_id=test_voice_1" \
  -F "duration=60" \
  -o output_1.wav
```

**Check logs for**:
```
Force English (en-us) - no language selection
Using speaker: en-us
language='English'
✅ Speaker embedding extracted successfully
✅ Saved speaker embedding for voice_id: test_voice_1
```

**Verify file**:
```bash
ls -lh output_1.wav
# Should be ~500KB-1MB
```

---

### Test 2: Generate with Cached Embedding (Second Time)
```bash
curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@test_audio.wav" \
  -F "script=This is the second test with cached embedding." \
  -F "voice_id=test_voice_1" \
  -F "duration=60" \
  -o output_2.wav
```

**Check logs for**:
```
✅ Using cached speaker embedding for voice_id: test_voice_1
```

**Compare timing**:
```bash
# First request: ~30-45 seconds
# Second request: ~20-30 seconds (faster due to caching)
```

---

### Test 3: Verify Embedding Persistence
```bash
# Check if embedding file exists
ls -la backend/OpenVoice/checkpoints_v2/custom_voices/test_voice_1/

# Expected output:
# -rw-r--r-- speaker_embedding.pth
# -rw-r--r-- reference_*.wav
```

---

### Test 4: Different Voice Identity
```bash
curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@different_voice.wav" \
  -F "script=This is a different voice." \
  -F "voice_id=test_voice_2" \
  -F "duration=60" \
  -o output_different.wav
```

**Verify different voice**:
```bash
# output_1.wav and output_different.wav should sound different
# Both should be in English
```

---

## Minimal Dependencies

### Required
- Python 3.8+
- PyTorch (with CUDA support recommended)
- OpenVoice v2 checkpoints
- Flask + CORS

### Optional
- FFmpeg (for audio conversion, but librosa fallback works)
- CUDA (CPU works but slower)

### Check Installation
```bash
# Check Python
python --version

# Check PyTorch
python -c "import torch; print(f'PyTorch: {torch.__version__}, CUDA: {torch.cuda.is_available()}')"

# Check OpenVoice
cd backend/OpenVoice
python -c "from openvoice import se_extractor; print('✅ OpenVoice installed')"
```

---

## Minimal Verification Checklist

- [ ] Server starts without errors
- [ ] Health check returns `status: ok`
- [ ] First generation creates output audio
- [ ] Logs show "Force English (en-us)"
- [ ] Logs show "language='English'"
- [ ] Embedding file created in checkpoints_v2/custom_voices/
- [ ] Second generation shows "Using cached speaker embedding"
- [ ] Second generation is faster than first
- [ ] Output audio is in English
- [ ] Different voice_ids produce different voices

---

## Minimal Troubleshooting

### Issue: Server won't start
```bash
# Check Python version
python --version  # Should be 3.8+

# Check dependencies
pip install flask flask-cors torch librosa soundfile

# Check CUDA
python -c "import torch; print(torch.cuda.is_available())"
```

### Issue: "Chinese speech appearing"
```bash
# Clear Python cache
find . -type d -name __pycache__ -exec rm -r {} +

# Restart server
# Check logs for "language='English'"
```

### Issue: "Embedding not cached"
```bash
# Check if file exists
ls backend/OpenVoice/checkpoints_v2/custom_voices/test_voice_1/speaker_embedding.pth

# Check logs for "Saved speaker embedding"
# Ensure voice_id is provided in request
```

### Issue: "Slow processing"
```bash
# Check if using GPU
grep "Using device:" server.log
# Should show: "Using device: cuda"

# If CPU, install CUDA:
# https://pytorch.org/get-started/locally/
```

---

## Minimal Performance Test

```bash
#!/bin/bash

echo "Testing performance..."

# First generation (with extraction)
echo "First generation (with embedding extraction)..."
time curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@test.wav" \
  -F "script=First test." \
  -F "voice_id=perf_test" \
  -F "duration=60" \
  -o output_1.wav

# Second generation (with cache)
echo "Second generation (with cached embedding)..."
time curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@test.wav" \
  -F "script=Second test." \
  -F "voice_id=perf_test" \
  -F "duration=60" \
  -o output_2.wav

echo "Done!"
```

Expected result:
- First: ~30-45 seconds
- Second: ~20-30 seconds (33% faster)

---

## Minimal Configuration

### Environment Variables
```bash
# Optional: Set OpenVoice server URL
export OPENVOICE_URL=http://localhost:7000

# Optional: Set device
export TORCH_DEVICE=cuda  # or cpu
```

### Server Configuration
```python
# In backend/OpenVoice/openvoice/server.py

# Language (always English)
language = 'en-us'

# Base speaker (always en-us)
speaker = 'en-us'

# TTS language parameter (always English)
language='English'

# Cache directory
checkpoints_v2/custom_voices/{voice_id}/speaker_embedding.pth
```

---

## Minimal API Reference

### Endpoint: `/clone-and-tts`
**Method**: POST
**Content-Type**: multipart/form-data

**Parameters**:
- `reference` (file): Reference audio (WAV, MP3, WebM)
- `script` (string): Text to synthesize
- `voice_id` (string): Unique voice identifier
- `duration` (integer): Target duration in seconds (30-300)

**Response**: Audio file (WAV format)

**Example**:
```bash
curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@voice.wav" \
  -F "script=Hello world." \
  -F "voice_id=my_voice" \
  -F "duration=60" \
  -o output.wav
```

---

### Endpoint: `/health`
**Method**: GET

**Response**:
```json
{
  "status": "ok",
  "device": "cuda",
  "models_loaded": true
}
```

---

### Endpoint: `/supported-languages`
**Method**: GET

**Response**:
```json
{
  "languages": ["en-us", "en-au", "en-br", "es", "fr", "jp", "kr", "zh"]
}
```

---

### Endpoint: `/stored-voices`
**Method**: GET

**Response**:
```json
{
  "voices": [
    {
      "voice_id": "test_voice_1",
      "file_count": 2,
      "files": ["speaker_embedding.pth", "reference_*.wav"]
    }
  ]
}
```

---

## Minimal Deployment

### Step 1: Backup
```bash
cp -r backend/OpenVoice/checkpoints_v2 backend/OpenVoice/checkpoints_v2.backup
```

### Step 2: Deploy
```bash
# Replace server.py with updated version
cp backend/OpenVoice/openvoice/server.py backend/OpenVoice/openvoice/server.py.backup
# Copy new server.py
```

### Step 3: Restart
```bash
# Kill old process
pkill -f "python.*server.py"

# Start new process
cd backend/OpenVoice
python openvoice/server.py &
```

### Step 4: Verify
```bash
curl http://localhost:7000/health
```

---

## Minimal Rollback

```bash
# Stop server
pkill -f "python.*server.py"

# Restore backup
cp backend/OpenVoice/openvoice/server.py.backup backend/OpenVoice/openvoice/server.py

# Restart
cd backend/OpenVoice
python openvoice/server.py &

# Verify
curl http://localhost:7000/health
```

---

## Minimal Success Criteria

✅ **Success when**:
1. Server starts without errors
2. Health check returns `status: ok`
3. First generation creates audio file
4. Logs show "Force English (en-us)"
5. Embedding file created
6. Second generation shows "Using cached speaker embedding"
7. Output audio is in English
8. No Chinese or mixed languages

❌ **Failure when**:
1. Server crashes on startup
2. Health check fails
3. Audio generation fails
4. Logs show Chinese language
5. Embedding not created
6. Second generation still extracts embedding
7. Output contains non-English speech

---

## Minimal Next Steps

1. **Test**: Run minimal test commands above
2. **Verify**: Check all success criteria
3. **Monitor**: Watch server logs for issues
4. **Deploy**: Roll out to production
5. **Document**: Update team documentation
6. **Support**: Help users with new system

---

## Minimal Support

### Common Issues
- **"Chinese speech"**: Clear cache, restart server
- **"Slow processing"**: Check GPU usage, verify caching
- **"Embedding not found"**: Ensure voice_id provided
- **"Server won't start"**: Check dependencies, verify CUDA

### Getting Help
1. Check server logs: `grep ERROR server.log`
2. Run health check: `curl http://localhost:7000/health`
3. Test with sample audio: Use test commands above
4. Review documentation: See IMPLEMENTATION_FIX_ENGLISH_VOICE.md

---

## Minimal Metrics

| Metric | Before | After | Status |
|--------|--------|-------|--------|
| Language | Mixed | English | ✅ |
| Voice Consistency | Variable | Consistent | ✅ |
| Performance | 30-45s | 20-30s (cached) | ✅ |
| Storage | 0 bytes | 256 bytes/voice | ✅ |
| User Experience | Unpredictable | Predictable | ✅ |

---

## Minimal Summary

**What Changed**:
- Language forced to English
- Speaker embeddings cached
- Base speaker fixed to en-us
- English text cleaner used

**Why It Matters**:
- No more Chinese speech
- Consistent voice identity
- Faster processing
- Better user experience

**How to Use**:
- Start server: `python openvoice/server.py`
- Make request: `curl -X POST http://localhost:7000/clone-and-tts ...`
- Check logs: `grep "Using cached speaker embedding"`

**Success Criteria**:
- ✅ English speech only
- ✅ Consistent voice identity
- ✅ Faster on cached requests
- ✅ No errors in logs
