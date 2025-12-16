import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(req: NextRequest) {
  try {
    // Extract twinId from URL path
    const url = new URL(req.url)
    const pathParts = url.pathname.split('/')
    const twinId = pathParts[3] // /api/twins/[id]/reference -> index 3

    console.log('📤 Uploading reference audio for twin:', twinId)

    if (!twinId) {
      return NextResponse.json(
        { error: 'Twin ID is required' },
        { status: 400 }
      )
    }

    const formData = await req.formData()
    const audioFile = formData.get('audio') as File

    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      )
    }

    console.log('📁 Audio file:', audioFile.name, 'Size:', audioFile.size, 'Type:', audioFile.type)

    // Convert File to Buffer
    const arrayBuffer = await audioFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload to Supabase Storage using service role (bypasses RLS)
    const fileName = `reference/${twinId}.webm`
    console.log('💾 Uploading to Supabase:', fileName)
    
    const { error: uploadError } = await supabaseServer.storage
      .from('audio')
      .upload(fileName, buffer, {
        contentType: 'audio/webm',
        upsert: true
      })

    if (uploadError) {
      console.error('❌ Storage upload error:', uploadError)
      return NextResponse.json(
        { error: `Upload failed: ${uploadError.message}` },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: { publicUrl } } = supabaseServer.storage
      .from('audio')
      .getPublicUrl(fileName)

    console.log('✅ File uploaded, public URL:', publicUrl)

    // Update twins table with reference URL
    console.log('🔄 Updating twins table...')
    const { error: updateError } = await supabaseServer
      .from('twins')
      .update({
        reference_audio_url: publicUrl
      })
      .eq('id', twinId)

    if (updateError) {
      console.error('❌ Database update error:', updateError)
      return NextResponse.json(
        { error: `Database update failed: ${updateError.message}` },
        { status: 500 }
      )
    }

    console.log('✅ Reference audio saved successfully')
    return NextResponse.json({
      success: true,
      reference_audio_url: publicUrl
    })

  } catch (error: any) {
    console.error('❌ Reference upload error:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
