  // lib/elevenlabs.ts
import { ElevenLabsClient, play } from '@elevenlabs/elevenlabs-js';

export const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY!
})