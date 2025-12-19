'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

interface Twin {
  id: string
  name: string
  reference_audio_url: string | null
}

export default function Generate() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialTwinId = searchParams.get('twin_id')

  const [twins, setTwins] = useState<Twin[]>([])
  const [selectedTwin, setSelectedTwin] = useState<string>(initialTwinId || '')
  const [prompt, setPrompt] = useState('')
  const [script, setScript] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [generatingScript, setGeneratingScript] = useState(false)
  const [generatingAudio, setGeneratingAudio] = useState(false)
  const [error, setError] = useState('')
  const [user, setUser] = useState<any>(null)
  const [duration, setDuration] = useState(60)

  useEffect(() => {
    loadTwins()
  }, [])

  const loadTwins = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser()

      if (!currentUser) {
        router.push('/login')
        return
      }

      setUser(currentUser)

      const { data: userTwins } = await supabase
        .from('twins')
        .select('id, name, reference_audio_url')
        .eq('user_id', currentUser.id)
        .not('reference_audio_url', 'is', null)

      setTwins(userTwins || [])

      if (initialTwinId && userTwins?.some(t => t.id === initialTwinId)) {
        setSelectedTwin(initialTwinId)
      }
    } catch (error) {
      console.error('Error loading twins:', error)
    }
  }

  const generateScript = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt')
      return
    }

    if (prompt.trim().length < 10) {
      setError('Prompt must be at least 10 characters long')
      return
    }

    if (!selectedTwin) {
      setError('Please select a twin')
      return
    }

    if (duration < 30 || duration > 300) {
      setError('Duration must be between 30 and 300 seconds')
      return
    }

    setGeneratingScript(true)
    setError('')

    try {
      const res = await fetch('/api/generate/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          twin_id: selectedTwin,
          prompt,
          duration,
        }),
      })

      const data = await res.json()

      if (res.ok && data.script) {
        // Validate script is not empty and is English
        if (!data.script.trim()) {
          setError('Generated script is empty. Please try again.')
          return
        }
        setScript(data.script)
      } else {
        setError(data.error || 'Failed to generate script')
      }
    } catch (error) {
      setError('Network error. Please try again.')
      console.error('Error:', error)
    } finally {
      setGeneratingScript(false)
    }
  }

  const generateAudio = async () => {
    if (!script.trim()) {
      setError('Please generate a script first')
      return
    }

    if (!selectedTwin) {
      setError('Please select a twin')
      return
    }

    if (duration < 30 || duration > 300) {
      setError('Duration must be between 30 and 300 seconds')
      return
    }

    setGeneratingAudio(true)
    setError('')

    try {
      const res = await fetch('/api/generate/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          twin_id: selectedTwin,
          script,
          duration,
        }),
      })

      // Check if response is JSON
      const contentType = res.headers.get('content-type')
      if (!contentType?.includes('application/json')) {
        const text = await res.text()
        console.error('Non-JSON response:', text)
        setError(`Server error: ${text.substring(0, 100)}`)
        return
      }

      const data = await res.json()

      if (res.ok && data.audio_url) {
        if (!data.audio_url.trim()) {
          setError('Generated audio URL is empty')
          return
        }
        setAudioUrl(data.audio_url)
      } else {
        setError(data.error || 'Audio generation failed')
      }
    } catch (error: any) {
      console.error('Error:', error)
      setError(`Error: ${error.message}. Check server logs and ensure OpenVoice is running on http://localhost:7000`)
    } finally {
      setGeneratingAudio(false)
    }
  }

  const downloadAudio = () => {
    if (audioUrl) {
      const a = document.createElement('a')
      a.href = audioUrl
      a.download = `audio-${Date.now()}.wav`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard" className="text-blue-500 hover:text-blue-600 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-4xl font-bold text-gray-900">Generate Content</h1>
          <p className="text-gray-600 mt-2">Create scripts and generate audio with your voice twin</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* Twin Selection */}
          <div className="mb-8">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Select Voice Twin
            </label>
            <select
              value={selectedTwin}
              onChange={(e) => setSelectedTwin(e.target.value)}
              className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            >
              <option value="">Choose a twin...</option>
              {twins.map((twin) => (
                <option key={twin.id} value={twin.id}>
                  {twin.name}
                </option>
              ))}
            </select>
            {twins.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">
                No voice twins available. <Link href="/onboarding" className="text-blue-500 hover:underline">Create one first</Link>
              </p>
            )}
          </div>

          {/* Duration Selection */}
          <div className="mb-8">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Voice Duration (seconds)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="30"
                max="300"
                step="10"
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value))}
                className="flex-1 h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer"
              />
              <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-lg font-semibold min-w-fit">
                {Math.floor(duration / 60)}:{String(duration % 60).padStart(2, '0')}
              </div>
            </div>
            <p className="text-sm text-gray-500 mt-2">
              Set how long the generated voice should be (30 seconds to 5 minutes)
            </p>
          </div>

          {/* Prompt Input */}
          <div className="mb-8">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              What should your twin say?
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="E.g., 'Create a greeting for my YouTube video' or 'Generate a podcast intro about AI'"
              className="w-full p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none resize-none"
              rows={4}
            />
            <p className="text-sm text-gray-500 mt-2">
              Be specific about what you want your twin to say
            </p>
          </div>

          {/* Generate Script Button */}
          <button
            onClick={generateScript}
            disabled={generatingScript || !selectedTwin || !prompt.trim()}
            className="w-full mb-8 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white p-4 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingScript ? '✍️ Generating Script...' : '✍️ Generate Script with Gemini'}
          </button>

          {/* Generated Script Display */}
          {script && (
            <div className="mb-8 p-6 bg-blue-50 border-2 border-blue-200 rounded-lg">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Generated Script</h2>
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{script}</p>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setScript('')}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  Clear
                </button>
                <button
                  onClick={() => {
                    const edited = window.prompt('Edit script:', script)
                    if (edited) setScript(edited)
                  }}
                  className="flex-1 bg-blue-300 hover:bg-blue-400 text-blue-800 px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  Edit
                </button>
              </div>
            </div>
          )}

          {/* Generate Audio Button */}
          {script && selectedTwin && (
            <button
              onClick={generateAudio}
              disabled={generatingAudio}
              className="w-full mb-8 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white p-4 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generatingAudio ? '🎵 Cloning voice & generating audio...' : '🎵 Generate Audio with Cloned Voice'}
            </button>
          )}

          {/* Generated Audio Display */}
          {audioUrl && (
            <div className="p-6 bg-green-50 border-2 border-green-200 rounded-lg">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Generated Audio</h2>
              <audio
                src={audioUrl}
                controls
                className="w-full mb-4 rounded-lg"
              />
              <div className="flex gap-2">
                <button
                  onClick={downloadAudio}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  ⬇️ Download Audio
                </button>
                <button
                  onClick={() => window.open(audioUrl, '_blank')}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  🔗 Open in New Tab
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
