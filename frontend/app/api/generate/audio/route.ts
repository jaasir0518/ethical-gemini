import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { openvoiceTTS } from '@/lib/openvoice'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  try {
    const { twin_id, script, duration = 60 } = await req.json()

    console.log(`🎵 Generating audio for twin ${twin_id}`)

    if (!twin_id || !script) {
      return NextResponse.json(
        { error: 'Missing twin_id or script' },
        { status: 400 }
      )
    }

    // Validate duration
    if (typeof duration !== 'number' || duration < 30 || duration > 300) {
      return NextResponse.json(
        { error: 'Duration must be a number between 30 and 300 seconds' },
        { status: 400 }
      )
    }

    // Validate script is not empty
    if (!script.trim()) {
      return NextResponse.json(
        { error: 'Script cannot be empty' },
        { status: 400 }
      )
    }

    // Load twin with reference audio URL using server client
    const { data: twin, error: twinError } = await supabaseServer
      .from('twins')
      .select('id, reference_audio_url, policy')
      .eq('id', twin_id)
      .single()

    if (twinError || !twin) {
      console.error('Twin not found:', twinError)
      return NextResponse.json({ error: 'Twin not found' }, { status: 404 })
    }

    if (!twin.reference_audio_url) {
      return NextResponse.json(
        { error: 'Voice reference not ready. Record voice samples first.' },
        { status: 400 }
      )
    }

    // Generate audio with OpenVoice
    console.log('📥 Calling OpenVoice TTS...')
    console.log('Reference URL:', twin.reference_audio_url)
    console.log('Script length:', script.length)
    
    let audioBuffer
    try {
      audioBuffer = await openvoiceTTS({
        script,
        referenceUrl: twin.reference_audio_url,
        twinId: twin_id,
        language: 'en-us',
        duration,
      })
    } catch (openvoiceError: any) {
      console.error('❌ OpenVoice error:', openvoiceError.message)
      return NextResponse.json(
        { 
          error: `OpenVoice failed: ${openvoiceError.message}. Make sure OpenVoice server is running on http://localhost:7000` 
        },
        { status: 500 }
      )
    }

    // Compute hash
    const audioHash = crypto
      .createHash('sha256')
      .update(audioBuffer)
      .digest('hex')

    // Upload to Supabase Storage
    const fileName = `audio/${twin_id}-${Date.now()}.wav`
    console.log('📤 Uploading to Supabase:', fileName)
    
    const { error: storageError } = await supabaseServer.storage
      .from('audio')
      .upload(fileName, audioBuffer, {
        contentType: 'audio/wav',
        upsert: true,
      })

    if (storageError) {
      console.error('Storage error:', storageError)
      throw new Error('Storage upload failed: ' + storageError.message)
    }

    const audioUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/audio/${fileName}`

    // Build manifest
    const manifest = {
      audio_hash: audioHash,
      twin_id,
      script_hash: crypto.createHash('sha256').update(script).digest('hex'),
      timestamp: new Date().toISOString(),
      policy_version: 1,
    }

    // Save generation record
    console.log('💾 Saving generation record...')
    const { error: dbError } = await supabaseServer.from('generations').insert({
      twin_id,
      prompt: script,
      script,
      audio_url: audioUrl,
      manifest,
    })

    if (dbError) {
      console.error('Database error:', dbError)
      throw new Error('Database save failed: ' + dbError.message)
    }

    console.log('✅ Audio generated and saved:', audioUrl)
    return NextResponse.json({
      audio_url: audioUrl,
      manifest,
      success: true,
    })
  } catch (error: any) {
    console.error('❌ Audio generation failed:', error)
    return NextResponse.json(
      { error: error.message || 'Audio generation failed' },
      { status: 500 }
    )
  }
}
