// app/api/elevenlabs/create-voice/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const twinId = formData.get('twin_id') as string
    const name = formData.get('name') as string || 'Voice Twin'

    console.log('Create voice request:', { twinId, name })

    if (!twinId) {
      return NextResponse.json(
        { error: 'Missing twin_id' },
        { status: 400 }
      )
    }

    // Get all audio files from formData
    const audioFiles: File[] = []
    for (const [key, value] of formData.entries()) {
      if (key.startsWith('file') && value instanceof File) {
        audioFiles.push(value)
      }
    }

    console.log('Audio files found:', audioFiles.length)

    if (audioFiles.length < 3) {
      return NextResponse.json(
        { error: 'At least 3 audio samples required' },
        { status: 400 }
      )
    }

    // Verify twin exists and belongs to authenticated user
    // Get user from request headers (Supabase auth token)
    const authHeader = req.headers.get('authorization')
    if (!authHeader) {
      console.error('No auth header provided')
      return NextResponse.json(
        { error: 'Unauthorized - missing auth header' },
        { status: 401 }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    console.log('Verifying token...')
    const { data: { user }, error: userError } = await supabase.auth.getUser(token)
    
    if (userError || !user) {
      console.error('Auth error:', userError)
      return NextResponse.json(
        { error: 'Unauthorized', details: userError?.message },
        { status: 401 }
      )
    }

    console.log('User verified:', user.id)

    const { data: twinData, error: twinError } = await supabaseServer
      .from('twins')
      .select('user_id, voice_id')
      .eq('id', twinId)

    console.log('Twin lookup result:', { twinData, twinError })

    if (twinError || !twinData || twinData.length === 0) {
      console.error('Twin not found:', { twinId, twinError })
      return NextResponse.json(
        { error: 'Twin not found or unauthorized', details: twinError?.message },
        { status: 404 }
      )
    }

    const twin = twinData[0]

    console.log('Twin data:', { twinId, userId: twin.user_id, voiceId: twin.voice_id })

    if (twin.user_id !== user.id) {
      console.error('User mismatch:', { twinUserId: twin.user_id, userId: user.id })
      return NextResponse.json(
        { error: 'Unauthorized - twin does not belong to user' },
        { status: 403 }
      )
    }

    // Check if voice already created
    if (twin.voice_id) {
      console.log('Voice already exists:', twin.voice_id)
      return NextResponse.json(
        { error: 'Voice already created for this twin', voice_id: twin.voice_id },
        { status: 400 }
      )
    }

    // Prepare FormData for ElevenLabs API
    const elevenLabsFormData = new FormData()
    elevenLabsFormData.append('name', `${name}-${twinId.slice(0, 8)}`)
    
    // Add all audio files
    for (let i = 0; i < audioFiles.length; i++) {
      elevenLabsFormData.append('files', audioFiles[i])
    }

    // Optional: Add description and labels
    elevenLabsFormData.append('description', 'Ethical Gemini Voice Twin')
    elevenLabsFormData.append('labels', JSON.stringify({ source: 'ethical-gemini' }))

    // Call ElevenLabs API to create voice
    let elevenLabsResponse
    try {
      elevenLabsResponse = await fetch('https://api.elevenlabs.io/v1/voices/add', {
        method: 'POST',
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY!,
        },
        body: elevenLabsFormData,
      })
    } catch (fetchError: any) {
      console.error('ElevenLabs fetch error:', fetchError)
      return NextResponse.json(
        { 
          error: 'Failed to connect to ElevenLabs API',
          details: fetchError.message 
        },
        { status: 500 }
      )
    }

    if (!elevenLabsResponse.ok) {
      let errorDetails = ''
      try {
        const errorData = await elevenLabsResponse.json()
        errorDetails = JSON.stringify(errorData)
        console.error('ElevenLabs API error:', errorData)
      } catch {
        errorDetails = await elevenLabsResponse.text()
        console.error('ElevenLabs API error (text):', errorDetails)
      }

      return NextResponse.json(
        { 
          error: 'Failed to create voice with ElevenLabs',
          details: errorDetails,
          status: elevenLabsResponse.status
        },
        { status: elevenLabsResponse.status }
      )
    }

    let voiceData
    try {
      voiceData = await elevenLabsResponse.json()
    } catch (parseError: any) {
      console.error('Failed to parse ElevenLabs response:', parseError)
      return NextResponse.json(
        { error: 'Invalid response from ElevenLabs', details: parseError.message },
        { status: 500 }
      )
    }

    const voiceId = voiceData.voice_id

    if (!voiceId) {
      console.error('No voice_id in response:', voiceData)
      return NextResponse.json(
        { error: 'No voice_id returned from ElevenLabs', details: JSON.stringify(voiceData) },
        { status: 500 }
      )
    }

    // Generate cryptographic keypair for this twin
    const { generateKeypair } = await import('../../../../lib/crypto')
    const keypair = generateKeypair()
    
    // Convert keys to base64 for storage
    const publicKey = Buffer.from(keypair.publicKey).toString('base64')
    const privateKey = Buffer.from(keypair.secretKey).toString('base64')
    
    // TODO: In production, encrypt the private key before storing
    // For now, storing as-is (NOT SECURE FOR PRODUCTION)

    // Update twin record with voice_id and keys
    const { error: updateError } = await supabaseServer
      .from('twins')
      .update({
        voice_id: voiceId,
        public_key: publicKey,
        private_key_encrypted: privateKey, // Should be encrypted in prod
      })
      .eq('id', twinId)

    if (updateError) {
      console.error('Failed to update twin:', updateError)
      // Voice was created but DB update failed - log for manual recovery
      return NextResponse.json(
        { 
          error: 'Voice created but failed to save. Contact support.',
          voice_id: voiceId 
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      voice_id: voiceId,
      twin_id: twinId,
      message: 'Voice twin created successfully! ✅',
      samples_used: audioFiles.length
    })

  } catch (error: any) {
    console.error('Create voice error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}

// GET endpoint to check voice creation status
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const twinId = searchParams.get('twin_id')

    if (!twinId) {
      return NextResponse.json(
        { error: 'Missing twin_id' },
        { status: 400 }
      )
    }

    const authHeader = req.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Unauthorized - missing auth header' },
        { status: 401 }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await supabase.auth.getUser(token)
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { data: twin } = await supabaseServer
      .from('twins')
      .select('voice_id, created_at')
      .eq('id', twinId)
      .eq('user_id', user.id)
      .single()

    if (!twin) {
      return NextResponse.json(
        { error: 'Twin not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      twin_id: twinId,
      voice_id: twin.voice_id,
      status: twin.voice_id ? 'ready' : 'pending',
      created_at: twin.created_at
    })

  } catch (error: any) {
    console.error('Status check error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}