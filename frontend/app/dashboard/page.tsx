'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

interface Twin {
  id: string
  name: string
  reference_audio_url: string | null
  voice_status: string | null
  created_at: string
}

export default function Dashboard() {
  const router = useRouter()
  const [twins, setTwins] = useState<Twin[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    loadTwins()
  }, [])

  const loadTwins = async () => {
    try {
      // Get current user
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      
      if (!currentUser) {
        router.push('/login')
        return
      }

      setUser(currentUser)

      // Load user's twins
      const { data: userTwins, error } = await supabase
        .from('twins')
        .select('id, name, reference_audio_url, voice_status, created_at')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error loading twins:', error)
        return
      }

      setTwins(userTwins || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const createNewTwin = () => {
    router.push('/onboarding')
  }

  const deleteTwin = async (twinId: string) => {
    if (!confirm('Are you sure you want to delete this twin?')) return

    try {
      const { error } = await supabase
        .from('twins')
        .delete()
        .eq('id', twinId)

      if (error) throw error

      setTwins(twins.filter(t => t.id !== twinId))
    } catch (error) {
      console.error('Error deleting twin:', error)
      alert('Failed to delete twin')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-600">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Welcome, {user?.email}</p>
        </div>

        {/* Create New Twin Button */}
        <div className="mb-8">
          <button
            onClick={createNewTwin}
            className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-3 rounded-lg font-semibold transition-all"
          >
            + Create New Voice Twin
          </button>
        </div>

        {/* Twins Grid */}
        {twins.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-4">No voice twins yet. Create one to get started!</p>
            <button
              onClick={createNewTwin}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold"
            >
              Create First Twin
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {twins.map((twin) => (
              <div key={twin.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                {/* Card Header */}
                <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-4">
                  <h2 className="text-xl font-bold text-white">{twin.name}</h2>
                  <p className="text-blue-100 text-sm">
                    Created {new Date(twin.created_at).toLocaleDateString()}
                  </p>
                </div>

                {/* Card Body */}
                <div className="p-6">
                  {/* Status */}
                  <div className="mb-4">
                    {!twin.reference_audio_url ? (
                      <div className="flex items-center gap-2 text-yellow-600 bg-yellow-50 p-3 rounded-lg">
                        <span className="text-xl">⏳</span>
                        <span className="font-semibold">Record Voice</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
                        <span className="text-xl">✅</span>
                        <span className="font-semibold">Ready to Generate!</span>
                      </div>
                    )}
                  </div>

                  {/* Reference Audio Preview */}
                  {twin.reference_audio_url && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-2">Reference Audio:</p>
                      <audio
                        src={twin.reference_audio_url}
                        controls
                        className="w-full h-8 rounded"
                      />
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    {!twin.reference_audio_url ? (
                      <Link
                        href={`/record/${twin.id}`}
                        className="block w-full bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold text-center transition-colors"
                      >
                        🎤 Record Voice
                      </Link>
                    ) : (
                      <Link
                        href={`/generate?twin_id=${twin.id}`}
                        className="block w-full bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-semibold text-center transition-colors"
                      >
                        🎵 Generate Content
                      </Link>
                    )}

                    <button
                      onClick={() => deleteTwin(twin.id)}
                      className="w-full bg-red-100 hover:bg-red-200 text-red-700 px-4 py-2 rounded-lg font-semibold transition-colors"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
