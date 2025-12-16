// app/verify/[token]/page.tsx
import { supabase } from '@/lib/supabase'
import { Player } from '@/components/Player'
import { notFound } from 'next/navigation'

export default async function Verify({ params }: { params: { token: string } }) {
  // Fetch generation data from database using token
  const { data: generation, error } = await supabase
    .from('generations')
    .select(`
      *,
      twins (
        id,
        user_id,
        voice_id,
        policy
      )
    `)
    .eq('id', params.token)
    .single()

  if (error || !generation) {
    notFound()
  }

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Verification Result</h1>
          <p className="text-gray-600">
            Verify the authenticity of this AI-generated voice content
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <Player
            audioUrl={generation.audio_url}
            manifest={generation.manifest}
            signature={generation.signature}
          />
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-3 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            Content Information
          </h2>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <dt className="text-sm font-medium text-gray-500">Twin ID</dt>
              <dd className="text-sm text-gray-900 font-mono">{generation.twin_id}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Generated</dt>
              <dd className="text-sm text-gray-900">
                {new Date(generation.created_at).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Content Policy</dt>
              <dd className="text-sm text-gray-900">
                {generation.twins?.policy?.allow_ads && '✓ Ads allowed '}
                {generation.twins?.policy?.allow_politics ? '✓ Politics allowed' : '✗ No politics'}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Audio Hash</dt>
              <dd className="text-sm text-gray-900 font-mono truncate">
                {generation.manifest?.audio_hash?.slice(0, 16)}...
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>
            This verification page confirms the authenticity and authorization of AI-generated voice content.
          </p>
          <p className="mt-2">
            Powered by <span className="font-semibold">Ethical Gemini</span>
          </p>
        </div>
      </div>
    </div>
  )
}