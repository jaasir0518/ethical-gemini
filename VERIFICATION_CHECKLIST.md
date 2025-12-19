# English-Only TTS Implementation - Verification Checklist

## ✅ All Requirements Implemented

### 1. Lock Language to English by Default
- [x] `server.py` line 289: `language = 'en-us'` hardcoded
- [x] `openvoice.ts` line 48: Frontend sends `language: 'en-us'`
- [x] No language parameter exposed in API

### 2. Normalize Language in API
- [x] Unknown/missing language defaults to 'en-us'
- [x] English base speaker 'en-us' selected from available speakers
- [x] Script cleaned to ASCII only (no special Unicode)

### 3. Use English Text→Phoneme Pipeline
- [x] `config.json`: Changed `text_cleaners` from `cjke_cleaners2` to `english_cleaners`
- [x] `cleaners.py`: Added `english_cleaners()` function
- [x] Uses `english_to_lazy_ipa()` for English phoneme conversion
- [x] No Chinese or multilingual cleaners invoked

### 4. Reuse One Speaker Embedding Per Twin
- [x] `server.py` line 62: `speaker_embeddings_cache` dictionary
- [x] `server.py` line 64: `get_cached_speaker_embedding()` function
- [x] `server.py` line 82: `save_speaker_embedding()` function
- [x] Storage path: `checkpoints_v2/custom_voices/{voice_id}/speaker_embedding.pth`
- [x] Embeddings extracted once and reused for all generations

### 5. Keep Base Speaker Fixed, Let Converter Clone Identity
- [x] `server.py` line 355: Always uses `speaker='en-us'`
- [x] `server.py` lines 480-520: Tone color converter applies voice identity
- [x] Source embedding used to preserve user's voice characteristics
- [x] Base speaker style/language preserved while injecting user's voice

## Files Modified

1. **backend/OpenVoice/checkpoints_v2/base_speakers/ses/config.json**
   - Changed: `"text_cleaners": ["cjke_cleaners2"]` → `["english_cleaners"]`

2. **backend/OpenVoice/openvoice/text/cleaners.py**
   - Added: `english_cleaners()` function for English-only phoneme conversion

3. **backend/OpenVoice/openvoice/server.py**
   - Already has: Language locked to 'en-us'
   - Already has: Speaker embedding caching system
   - Already has: Tone color converter voice cloning
   - Already has: Script cleaning to ASCII

4. **frontend/lib/openvoice.ts**
   - Already has: Language forced to 'en-us'

## Expected Behavior

### On First Generation with voice_id:
1. Reference audio uploaded
2. Speaker embedding extracted from reference
3. Embedding saved to disk: `checkpoints_v2/custom_voices/{voice_id}/speaker_embedding.pth`
4. Embedding cached in memory
5. TTS generates English speech with base speaker
6. Tone color converter applies user's voice identity
7. Output: English speech with user's voice

### On Subsequent Generations with same voice_id:
1. Reference audio uploaded (or skipped if cached)
2. Cached speaker embedding loaded from disk
3. TTS generates English speech with base speaker
4. Tone color converter applies cached user's voice identity
5. Output: English speech with consistent user's voice

## No Chinese Output
- ✅ Language locked to English
- ✅ English cleaners used (no Chinese phoneme conversion)
- ✅ Base speaker is English
- ✅ No multilingual cleaner invoked
- ✅ Result: Chinese will never appear unless explicitly requested (not exposed in API)

## Consistent Voice Identity
- ✅ Speaker embedding cached per voice_id
- ✅ Embedding reused across all generations
- ✅ Tone color converter preserves user's voice characteristics
- ✅ Result: Cloned voice closely matches user's own voice
