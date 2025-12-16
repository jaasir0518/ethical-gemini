import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { generateKeypair } from '@/lib/crypto'
import naclUtil from 'tweetnacl-util'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    console.log('🔑 Generating keypair for twin:', params.id)
    
    const keypair = generateKeypair()
    const publicKey = naclUtil.encodeBase64(keypair.publicKey)
    const privateKey = naclUtil.encodeBase64(keypair.secretKey)

    const { error } = await supabaseServer
      .from('twins')
      .update({
        public_key: publicKey,
        private_key_encrypted: privateKey
      })
      .eq('id', params.id)

    if (error) {
      console.error('❌ Error updating keys:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log('✅ Keypair generated and saved')
    return NextResponse.json({ public_key: publicKey })
  } catch (error: any) {
    console.error('❌ Error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}