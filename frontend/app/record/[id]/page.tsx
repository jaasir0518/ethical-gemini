'use client'
import { useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Record() {
  const params = useParams()
  const twinId = params.id as string
  const router = useRouter()

  const [recordings, setRecordings] = useState<Blob[]>([])
  const [recording, setRecording] = useState(false)
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0)
  const [status, setStatus] = useState('Click a prompt to start recording')
  const [isCreating, setIsCreating] = useState(false)
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const prompts = [
    "Hello, this is my voice twin test.",
    "I love creating content for my audience.",
    "This AI voice sounds just like me!",
    "Ethical Gemini keeps my voice safe.",
    "Ready for ads, podcasts, and more."
  ]

  const startRecording = async (promptIndex: number) => {
    try {
      setCurrentPromptIndex(promptIndex)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' })
        stream.getTracks().forEach(track => track.stop())
        
        // Validate recording duration
        const isValid = await validateRecordingDuration(audioBlob)
        if (!isValid) {
          return
        }
        
        setRecordings(prev => [...prev, audioBlob])
        setStatus(`${recordings.length + 1}/5 samples recorded`)
      }

      recorder.start()
      mediaRecorderRef.current = recorder
      setRecording(true)
      setStatus('🔴 Recording... Click Stop when done')

    } catch (error: any) {
      console.error('Recording error:', error)
      setStatus('❌ Microphone access denied. Please allow microphone access.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop()
      setRecording(false)
    }
  }

  const validateRecordingDuration = (audioBlob: Blob): Promise<boolean> => {
    return new Promise((resolve) => {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer
          audioContext.decodeAudioData(arrayBuffer, (audioBuffer) => {
            const durationSeconds = audioBuffer.duration
            console.log(`Recording duration: ${durationSeconds.toFixed(2)}s`)
            
            if (durationSeconds < 10) {
              setStatus(`⚠️ Recording too short (${durationSeconds.toFixed(1)}s). Please record at least 10 seconds.`)
              resolve(false)
            } else {
              resolve(true)
            }
          }, () => {
            // If decode fails, allow it (might be a format issue but we'll let backend validate)
            console.warn('Could not decode audio for duration check')
            resolve(true)
          })
        } catch (error) {
          console.warn('Duration validation error:', error)
          resolve(true) // Allow if validation fails
        }
      }
      
      reader.readAsArrayBuffer(audioBlob)
    })
  }

  const saveReference = async () => {
    if (recordings.length < 3) {
      setStatus('⚠️ Please record at least 3 samples')
      return
    }

    setIsCreating(true)
    setStatus('Validating and saving reference audio...')

    try {
      // Pick best recording or use first one (simplified: use first)
      const referenceFile = recordings[0]

      // Final validation before upload
      const isValid = await validateRecordingDuration(referenceFile)
      if (!isValid) {
        setIsCreating(false)
        return
      }

      // Create FormData with audio file
      const formData = new FormData()
      formData.append('audio', referenceFile, 'reference.webm')

      // Upload via API endpoint (uses service role to bypass RLS)
      const response = await fetch(`/api/twins/${twinId}/reference`, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save reference')
      }

      const data = await response.json()

      setStatus('✅ Reference saved! Ready to generate.')
      
      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push('/dashboard')
      }, 2000)

    } catch (error: any) {
      console.error('Save reference error:', error)
      setStatus(`❌ Error: ${error.message}`)
      setIsCreating(false)
    }
  }

  return (
    <div className="min-h-screen p-8 max-w-2xl mx-auto bg-gray-50">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold mb-4">Record Voice Samples</h1>
        <p className="text-gray-600 mb-8">
          Record yourself reading these prompts clearly. We need at least 3 samples to create your voice reference.
        </p>

        <div className="mb-8 p-4 bg-blue-50 rounded-lg">
          <p className="text-lg font-medium">{status}</p>
          {recordings.length > 0 && (
            <div className="mt-2">
              <div className="flex gap-2">
                {recordings.map((_, i) => (
                  <div key={i} className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm">
                    ✓
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 mb-8">
          {prompts.map((prompt, i) => (
            <div 
              key={i} 
              className={`p-6 border-2 rounded-lg transition-all ${
                recording && currentPromptIndex === i
                  ? 'border-red-500 bg-red-50'
                  : recordings.length > i
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-300 bg-white hover:bg-gray-50 cursor-pointer'
              }`}
              onClick={() => !recording && recordings.length === i && startRecording(i)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-lg mb-2">"{prompt}"</p>
                  <p className="text-sm text-gray-500">Sample {i + 1} of 5</p>
                </div>
                {recordings.length > i && (
                  <div className="text-green-600 text-2xl">✓</div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          {recording ? (
            <button 
              onClick={stopRecording}
              className="w-full bg-red-500 hover:bg-red-600 text-white px-8 py-4 rounded-lg font-bold text-lg transition-colors"
            >
              ⬛ Stop Recording
            </button>
          ) : recordings.length < prompts.length ? (
            <button 
              onClick={() => startRecording(recordings.length)}
              disabled={recordings.length === 0}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white px-8 py-4 rounded-lg font-bold text-lg transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              🎤 {recordings.length === 0 ? 'Start Recording' : 'Record Next Sample'}
            </button>
          ) : null}

          {recordings.length >= 3 && !recording && (
            <button 
              onClick={saveReference}
              disabled={isCreating}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-8 py-4 rounded-lg font-bold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? '⏳ Saving Reference...' : '✨ Save Voice Reference'}
            </button>
          )}

          {recordings.length > 0 && recordings.length < 3 && (
            <p className="text-center text-sm text-gray-500">
              Record at least {3 - recordings.length} more sample{3 - recordings.length > 1 ? 's' : ''} to continue
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
