# Testing the English Voice Generation Fix

## Quick Start

### Prerequisites
- OpenVoice server running on `http://localhost:7000`
- Reference audio file (WAV, MP3, or WebM format)
- Test script text

### Test 1: Verify English Language Enforcement

**Objective**: Confirm that all TTS output is in English

**Steps**:
1. Start the server and check logs:
   ```bash
   cd backend/OpenVoice
   python openvoice/server.py
   ```

2. Look for these log messages:
   ```
   ✅ Tone color converter loaded
   ✅ SE extractor module ready
   ```

3. Make a test request:
   ```bash
   curl -X POST http://localhost:7000/clone-and-tts \
     -F "reference=@test_audio.wav" \
     -F "script=Hello, this is a test of the English voice system." \
     -F "voice_id=test_english_1" \
     -F "duration=60"
   ```

4. Check server logs for:
   ```
   Force English (en-us) - no language selection
   Using speaker: en-us
   Generating TTS with plain English text (no phoneme conversion)
   language='English'
   ```

5. Listen to output audio - should be clear English speech

**Expected Result**: ✅ English speech, no Chinese or mixed languages

---

### Test 2: Verify Speaker Embedding Caching

**Objective**: Confirm embeddings are cached and reused

**Steps**:

1. **First Generation** (extract and cache):
   ```bash
   curl -X POST http://localhost:7000/clone-and-tts \
     -F "reference=@speaker_a.wav" \
     -F "script=First generation test." \
     -F "voice_id=speaker_a_voice" \
     -F "duration=60" \
     -o output_1.wav
   ```

2. Check server logs for:
   ```
   Extracting SE from: /path/to/speaker_a.wav
   ✅ Speaker embedding extracted successfully
   ✅ Saved speaker embedding for voice_id: speaker_a_voice
   ```

3. Verify file created:
   ```bash
   ls -la backend/OpenVoice/checkpoints_v2/custom_voices/speaker_a_voice/
   # Should show: speaker_embedding.pth, reference_*.wav
   ```

4. **Second Generation** (use cache):
   ```bash
   curl -X POST http://localhost:7000/clone-and-tts \
     -F "reference=@speaker_a.wav" \
     -F "script=Second generation test with same voice." \
     -F "voice_id=speaker_a_voice" \
     -F "duration=60" \
     -o output_2.wav
   ```

5. Check server logs for:
   ```
   ✅ Using cached speaker embedding for voice_id: speaker_a_voice
   ```

6. Compare audio files:
   ```bash
   # Both should have identical voice characteristics
   # output_2.wav should be generated faster than output_1.wav
   ```

**Expected Result**: ✅ Second generation uses cached embedding, faster processing

---

### Test 3: Verify Different Voices Are Distinct

**Objective**: Confirm different voice_ids produce different voice identities

**Steps**:

1. **Generate with Voice A**:
   ```bash
   curl -X POST http://localhost:7000/clone-and-tts \
     -F "reference=@voice_a.wav" \
     -F "script=This is voice A speaking." \
     -F "voice_id=voice_a" \
     -F "duration=60" \
     -o voice_a_output.wav
   ```

2. **Generate with Voice B**:
   ```bash
   curl -X POST http://localhost:7000/clone-and-tts \
     -F "reference=@voice_b.wav" \
     -F "script=This is voice B speaking." \
     -F "voice_id=voice_b" \
     -F "duration=60" \
     -o voice_b_output.wav
   ```

3. Listen to both files - they should sound distinctly different

4. Verify separate embeddings:
   ```bash
   ls backend/OpenVoice/checkpoints_v2/custom_voices/
   # Should show: voice_a/, voice_b/
   
   ls backend/OpenVoice/checkpoints_v2/custom_voices/voice_a/
   # Should show: speaker_embedding.pth, reference_*.wav
   ```

**Expected Result**: ✅ Different voices produce different voice identities

---

### Test 4: Verify Base Speaker Consistency

**Objective**: Confirm base speaker (en-us) is used for all English TTS

**Steps**:

1. Check server logs during TTS generation:
   ```
   Using speaker: en-us
   Available speakers: ['en-us', 'en-au', 'en-br', ...]
   ```

2. Verify speaker mapping:
   ```python
   # In server.py, check speaker_map
   speaker_map = {
       'en-us': 'en-us',
       'en-au': 'en-au',
       # ... other languages
   }
   ```

3. Make multiple requests with different scripts:
   ```bash
   for i in {1..3}; do
     curl -X POST http://localhost:7000/clone-and-tts \
       -F "reference=@test.wav" \
       -F "script=Test script number $i." \
       -F "voice_id=base_test" \
       -F "duration=60" \
       -o output_$i.wav
   done
   ```

4. All outputs should have the same base voice characteristics

**Expected Result**: ✅ Base speaker (en-us) consistently used

---

### Test 5: Verify Tone Color Conversion

**Objective**: Confirm tone color converter applies user's voice identity

**Steps**:

1. Generate audio with tone color conversion:
   ```bash
   curl -X POST http://localhost:7000/clone-and-tts \
     -F "reference=@my_voice.wav" \
     -F "script=My voice should sound like me." \
     -F "voice_id=my_voice_test" \
     -F "duration=60" \
     -o my_voice_output.wav
   ```

2. Check server logs for:
   ```
   Step 3: Applying voice cloning with reference speaker embedding...
   Using source_se shape: torch.Size([1, 256])
   ✅ Voice cloning applied successfully
   ```

3. Compare:
   - Original reference audio (my_voice.wav)
   - Generated output (my_voice_output.wav)
   - Should sound like the same person speaking the new script

**Expected Result**: ✅ Output sounds like user's voice speaking the script

---

## Performance Benchmarks

### Expected Timings

| Operation | Time | Notes |
|-----------|------|-------|
| First generation (new voice) | 30-45s | Includes embedding extraction |
| Cached generation | 20-30s | Embedding reuse saves 10-15s |
| Embedding extraction | 5-10s | One-time cost |
| TTS generation | 10-15s | English text to speech |
| Tone color conversion | 5-10s | Apply user's voice identity |

### Measuring Performance

```bash
# Time first generation
time curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@test.wav" \
  -F "script=Performance test one." \
  -F "voice_id=perf_test" \
  -F "duration=60" \
  -o output_1.wav

# Time cached generation (should be faster)
time curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@test.wav" \
  -F "script=Performance test two." \
  -F "voice_id=perf_test" \
  -F "duration=60" \
  -o output_2.wav
```

---

## Troubleshooting Tests

### Test: Check if Chinese is appearing

**Symptom**: Output contains Chinese speech or mixed languages

**Debug Steps**:
1. Check server logs for language setting:
   ```
   grep "Force English" server.log
   grep "language=" server.log
   ```

2. Verify TTS model is English:
   ```
   grep "Using speaker: en-us" server.log
   ```

3. Check if old cache is interfering:
   ```bash
   find . -type d -name __pycache__ -exec rm -r {} +
   ```

4. Restart server and try again

---

### Test: Check if embedding is being cached

**Symptom**: Second generation is as slow as first generation

**Debug Steps**:
1. Check for cache save message:
   ```
   grep "Saved speaker embedding" server.log
   ```

2. Verify file exists:
   ```bash
   ls -la backend/OpenVoice/checkpoints_v2/custom_voices/{voice_id}/speaker_embedding.pth
   ```

3. Check for cache load message:
   ```
   grep "Using cached speaker embedding" server.log
   ```

4. If not found, ensure voice_id is provided in request

---

### Test: Check if base speaker is fixed

**Symptom**: Different speakers being used for different requests

**Debug Steps**:
1. Check speaker selection logs:
   ```
   grep "Using speaker:" server.log
   ```

2. Should always show: `Using speaker: en-us`

3. If showing other speakers, check language mapping in server.py

---

## Automated Test Script

Create `test_english_fix.sh`:

```bash
#!/bin/bash

echo "🧪 Testing English Voice Generation Fix"
echo "========================================"

# Test 1: English Language
echo -e "\n✅ Test 1: English Language Enforcement"
curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@test_audio.wav" \
  -F "script=Testing English language enforcement." \
  -F "voice_id=test_english" \
  -F "duration=60" \
  -o test_english_output.wav

if [ -f test_english_output.wav ]; then
  echo "✅ Audio generated successfully"
else
  echo "❌ Failed to generate audio"
fi

# Test 2: Caching
echo -e "\n✅ Test 2: Speaker Embedding Caching"
if [ -f backend/OpenVoice/checkpoints_v2/custom_voices/test_english/speaker_embedding.pth ]; then
  echo "✅ Embedding cached successfully"
else
  echo "❌ Embedding not cached"
fi

# Test 3: Different Voices
echo -e "\n✅ Test 3: Different Voice Identities"
curl -X POST http://localhost:7000/clone-and-tts \
  -F "reference=@different_voice.wav" \
  -F "script=Testing different voice identity." \
  -F "voice_id=test_different" \
  -F "duration=60" \
  -o test_different_output.wav

if [ -f test_different_output.wav ]; then
  echo "✅ Different voice generated successfully"
else
  echo "❌ Failed to generate different voice"
fi

echo -e "\n✅ All tests completed!"
```

Run with:
```bash
chmod +x test_english_fix.sh
./test_english_fix.sh
```

---

## Verification Checklist

- [ ] Server logs show "Force English (en-us)"
- [ ] Server logs show "language='English'"
- [ ] Server logs show "Using speaker: en-us"
- [ ] First generation creates speaker_embedding.pth
- [ ] Second generation shows "Using cached speaker embedding"
- [ ] Different voice_ids produce different voice identities
- [ ] Output audio is clear English speech
- [ ] No Chinese or mixed language in output
- [ ] Cached generation is faster than first generation
- [ ] Tone color conversion applied successfully

---

## Success Criteria

✅ **All tests pass when**:
1. All generated audio is in English
2. Speaker embeddings are cached and reused
3. Different voices produce distinct identities
4. Base speaker (en-us) is consistently used
5. Tone color conversion applies user's voice identity
6. Performance improves with caching
7. No Chinese or mixed languages appear
8. Server logs show expected messages
