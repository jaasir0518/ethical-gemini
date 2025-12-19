// lib/openvoice.ts
export async function openvoiceTTS(params: {
  script: string;
  referenceUrl: string;
  twinId?: string;
  language?: string;
  duration?: number;
}): Promise<Buffer> {
  const baseUrl = process.env.OPENVOICE_URL || 'http://localhost:7000';
  
  try {
    // Validate inputs
    if (!params.script || !params.script.trim()) {
      throw new Error('Script cannot be empty');
    }

    if (!params.referenceUrl) {
      throw new Error('Reference URL is required');
    }

    if (params.duration && (params.duration < 30 || params.duration > 300)) {
      throw new Error('Duration must be between 30 and 300 seconds');
    }

    // 1. Download reference from Supabase
    console.log('🎤 Downloading reference audio from:', params.referenceUrl);
    const refRes = await fetch(params.referenceUrl);
    if (!refRes.ok) throw new Error(`Failed to fetch reference audio: ${refRes.status}`);
    
    const refArrayBuffer = await refRes.arrayBuffer();
    
    if (refArrayBuffer.byteLength === 0) {
      throw new Error('Reference audio is empty');
    }

    // Detect audio format from content-type or URL
    const contentType = refRes.headers.get('content-type') || 'audio/webm';
    let filename = 'reference.wav';
    let mimeType = contentType;
    
    if (contentType.includes('webm')) {
      filename = 'reference.webm';
      mimeType = 'audio/webm';
    } else if (contentType.includes('mp3')) {
      filename = 'reference.mp3';
      mimeType = 'audio/mpeg';
    } else if (contentType.includes('wav')) {
      filename = 'reference.wav';
      mimeType = 'audio/wav';
    } else if (contentType.includes('ogg')) {
      filename = 'reference.ogg';
      mimeType = 'audio/ogg';
    }
    
    console.log('📝 Reference audio format:', filename, 'Content-Type:', contentType);
    const refBlob = new Blob([refArrayBuffer], { type: mimeType });
    
    // 2. Call OpenVoice /clone-and-tts endpoint
    console.log('🎙️ Calling OpenVoice clone-and-tts at:', `${baseUrl}/clone-and-tts`);
    const formData = new FormData();
    formData.append('reference', refBlob, filename);
    formData.append('script', params.script);
    
    // Force English language (no language selection)
    formData.append('language', 'en-us');
    
    if (params.duration) {
      formData.append('duration', params.duration.toString());
    }
    
    if (params.twinId) {
      formData.append('voice_id', params.twinId);
    }
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minute timeout
    
    const res = await fetch(`${baseUrl}/clone-and-tts`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    if (!res.ok) {
      const errorText = await res.text();
      console.error('❌ OpenVoice error response:', errorText);
      throw new Error(`OpenVoice failed: ${res.status} ${errorText}`);
    }
    
    const audioArrayBuffer = await res.arrayBuffer();
    
    if (audioArrayBuffer.byteLength === 0) {
      throw new Error('Generated audio is empty');
    }

    console.log('✅ Audio generated successfully, size:', audioArrayBuffer.byteLength, 'bytes');
    return Buffer.from(audioArrayBuffer);
  } catch (error: any) {
    console.error('❌ OpenVoice TTS error:', error);
    throw error;
  }
}

/**
 * Check OpenVoice server health
 */
export async function checkOpenVoiceHealth(): Promise<boolean> {
  const baseUrl = process.env.OPENVOICE_URL || 'http://localhost:7000';
  
  try {
    const res = await fetch(`${baseUrl}/health`);
    if (!res.ok) return false;
    
    const data = await res.json();
    console.log('✅ OpenVoice server health:', data);
    return data.status === 'ok';
  } catch (error: any) {
    console.error('❌ OpenVoice health check failed:', error.message);
    return false;
  }
}

/**
 * Get supported languages from OpenVoice
 */
export async function getSupportedLanguages(): Promise<string[]> {
  const baseUrl = process.env.OPENVOICE_URL || 'http://localhost:7000';
  
  try {
    const res = await fetch(`${baseUrl}/supported-languages`);
    if (!res.ok) throw new Error(`Failed to fetch languages: ${res.status}`);
    
    const data = await res.json();
    return data.languages || [];
  } catch (error: any) {
    console.error('❌ Failed to get supported languages:', error.message);
    return ['en-us']; // fallback
  }
}
