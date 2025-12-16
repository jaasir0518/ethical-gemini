// lib/twinHelpers.ts
import { supabase } from '@/lib/supabase'
import { generateKeypair } from '@/lib/crypto'
import naclUtil from 'tweetnacl-util'

/**
 * Create a new voice twin with cryptographic keys
 */
export async function createTwinWithKeys(
  userId: string,
  policy: Record<string, boolean>
) {
  try {
    // Generate keypair
    const keypair = generateKeypair()
    const publicKey = naclUtil.encodeBase64(keypair.publicKey)
    const privateKey = naclUtil.encodeBase64(keypair.secretKey)

    // Create twin
    const { data: twin, error } = await supabase
      .from('twins')
      .insert({
        user_id: userId,
        policy,
        public_key: publicKey,
        private_key_encrypted: privateKey
      })
      .select()
      .single()

    if (error) throw error

    return { twin, error: null }
  } catch (error) {
    console.error('Error creating twin:', error)
    return { twin: null, error }
  }
}

/**
 * Add keys to an existing twin (if needed)
 */
export async function addKeysToTwin(twinId: string) {
  try {
    // Check if twin already has keys
    const { data: existing } = await supabase
      .from('twins')
      .select('public_key')
      .eq('id', twinId)
      .single()

    if (existing?.public_key) {
      return { success: true, message: 'Keys already exist' }
    }

    // Generate new keypair
    const keypair = generateKeypair()
    const publicKey = naclUtil.encodeBase64(keypair.publicKey)
    const privateKey = naclUtil.encodeBase64(keypair.secretKey)

    // Update twin
    const { error } = await supabase
      .from('twins')
      .update({
        public_key: publicKey,
        private_key_encrypted: privateKey
      })
      .eq('id', twinId)

    if (error) throw error

    return { success: true, message: 'Keys generated' }
  } catch (error) {
    console.error('Error adding keys:', error)
    return { success: false, error }
  }
}

/**
 * Get twin's private key for signing (use carefully!)
 */
export async function getTwinPrivateKey(twinId: string) {
  try {
    const { data: twin, error } = await supabase
      .from('twins')
      .select('private_key_encrypted')
      .eq('id', twinId)
      .single()

    if (error || !twin?.private_key_encrypted) {
      throw new Error('Private key not found')
    }

    return naclUtil.decodeBase64(twin.private_key_encrypted)
  } catch (error) {
    console.error('Error getting private key:', error)
    return null
  }
}

/**
 * Get twin's public key for verification
 */
export async function getTwinPublicKey(twinId: string) {
  try {
    const { data: twin, error } = await supabase
      .from('twins')
      .select('public_key')
      .eq('id', twinId)
      .single()

    if (error || !twin?.public_key) {
      throw new Error('Public key not found')
    }

    return twin.public_key
  } catch (error) {
    console.error('Error getting public key:', error)
    return null
  }
}