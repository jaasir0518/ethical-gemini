import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { verifySignature } from '@/lib/crypto'
import * as naclUtil from 'tweetnacl-util'

export async function POST(req: NextRequest) {
  try {
    const { manifest, signature, audio_hash, twin_id } = await req.json()

    console.log('🔍 Verifying audio for twin:', twin_id)

    if (!manifest || !signature || !twin_id) {
      return NextResponse.json(
        { error: 'Missing manifest, signature, or twin_id' },
        { status: 400 }
      )
    }

    // Fetch twin and creator info
    const { data: twin, error: twinError } = await supabaseServer
      .from('twins')
      .select('public_key, user_id')
      .eq('id', twin_id)
      .single()

    if (twinError || !twin) {
      console.error('❌ Twin not found:', twinError)
      return NextResponse.json(
        { authorized: false, reason: 'Twin not found' },
        { status: 404 }
      )
    }

    if (!twin.public_key) {
      return NextResponse.json(
        { authorized: false, reason: 'No public key found for twin' },
        { status: 400 }
      )
    }

    // Verify signature
    console.log('🔐 Verifying signature...')
    const publicKeyBase64 = twin.public_key
    const publicKey = naclUtil.decodeBase64(publicKeyBase64)
    const manifestJson = JSON.stringify(manifest)

    const isValid = verifySignature(manifestJson, signature, publicKey)

    if (!isValid) {
      console.warn('⚠️ Invalid signature')
      return NextResponse.json({
        authorized: false,
        reason: 'Invalid signature',
        twin_id,
        timestamp: new Date().toISOString()
      })
    }

    // Verify audio hash if provided
    if (audio_hash && manifest.audio_hash !== audio_hash) {
      console.warn('⚠️ Audio hash mismatch')
      return NextResponse.json({
        authorized: false,
        reason: 'Audio hash mismatch',
        twin_id,
        timestamp: new Date().toISOString()
      })
    }

    // Fetch creator info
    const { data: creator } = await supabaseServer
      .from('profiles')
      .select('name, handle')
      .eq('user_id', twin.user_id)
      .single()

    console.log('✅ Verification successful')
    return NextResponse.json({
      authorized: true,
      twin_id,
      creator_id: twin.user_id,
      creator_handle: creator?.handle,
      creator_name: creator?.name,
      manifest,
      timestamp: manifest.timestamp,
      verified_at: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('❌ Verification error:', error)
    return NextResponse.json(
      { error: 'Verification failed', details: error.message },
      { status: 500 }
    )
  }
}
