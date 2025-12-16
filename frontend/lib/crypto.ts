// lib/crypto.ts
import nacl from 'tweetnacl'

/**
 * Generate a new Ed25519 keypair for signing/verification
 * Used when creating a new voice twin
 */
export function generateKeypair() {
  return nacl.sign.keyPair()
}

/**
 * Sign a message with a private key
 * Returns the signature as a base64 string
 */
export function signMessage(message: string, secretKey: Uint8Array): string {
  const messageBytes = new TextEncoder().encode(message)
  const signature = nacl.sign.detached(messageBytes, secretKey)
  return Buffer.from(signature).toString('base64')
}

/**
 * Verify a signature against a message and public key
 * Returns true if signature is valid
 */
export function verifySignature(
  message: string, 
  signatureBase64: string, 
  publicKey: Uint8Array
): boolean {
  try {
    const messageBytes = new TextEncoder().encode(message)
    const signature = Buffer.from(signatureBase64, 'base64')
    
    return nacl.sign.detached.verify(
      messageBytes,
      signature,
      publicKey
    )
  } catch (error) {
    console.error('Signature verification error:', error)
    return false
  }
}

/**
 * Hash audio data for manifest
 */
export function hashAudioData(audioBuffer: Buffer): string {
  const crypto = require('crypto')
  return crypto.createHash('sha256').update(audioBuffer).digest('hex')
}

/**
 * Create a signed manifest for generated audio
 */
export function createManifest(data: {
  audio_hash: string
  twin_id: string
  script_hash: string
  policy_version: number
  timestamp: string
}) {
  return {
    audio_hash: data.audio_hash,
    twin_id: data.twin_id,
    script_hash: data.script_hash,
    timestamp: data.timestamp,
    policy_version: data.policy_version,
    version: '1.0'
  }
}