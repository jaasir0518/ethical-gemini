// app/onboarding/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { generateKeypair } from '@/lib/crypto'

export default function Onboarding() {
  const [name, setName] = useState('')
  const [twitter, setTwitter] = useState('')
  const [allowAds, setAllowAds] = useState(true)
  const [allowPolitics, setAllowPolitics] = useState(false)
  const [allowExplainers, setAllowExplainers] = useState(true)
  const [allowFinancialAdvice, setAllowFinancialAdvice] = useState(false)
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    // Check if user is authenticated
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push('/login')
      } else {
        setUser(data.user)
      }
    })
  }, [router])

  const createTwin = async () => {
    if (!name.trim()) {
      alert('Please enter your name')
      return
    }

    setLoading(true)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        alert('Please log in first')
        return
      }

      // Generate cryptographic keypair
      const keypair = generateKeypair()
      const publicKey = Buffer.from(keypair.publicKey).toString('base64')
      const privateKey = Buffer.from(keypair.secretKey).toString('base64')

      // Create twin record with keys
      const { data: twinData, error } = await supabase
        .from('twins')
        .insert({
          user_id: user.id,
          name: name.trim(),
          policy: {
            allow_ads: allowAds,
            allow_politics: allowPolitics,
            allow_explainers: allowExplainers,
            allow_financial_advice: allowFinancialAdvice
          },
          public_key: publicKey,
          private_key_encrypted: privateKey
        })
        .select()

      if (error) {
        console.error('Error creating twin:', error)
        alert('Failed to create twin: ' + error.message)
        return
      }

      if (!twinData || twinData.length === 0) {
        alert('Twin created but no data returned')
        return
      }

      const twin = twinData[0]
      console.log('Twin created with keys:', twin.id)
      router.push(`/record/${twin.id}`)
    } catch (error) {
      console.error('Error:', error)
      alert('An error occurred: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">
            Create Your Voice Twin
          </h1>
          <p className="text-gray-600 text-lg">
            Set up your AI voice clone in just a few steps
          </p>
        </div>

        {/* Main Form Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
          
          {/* Step Indicator */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-full bg-purple-500 text-white flex items-center justify-center font-bold">
                1
              </div>
              <div className="w-20 h-1 bg-gray-200 mx-2"></div>
              <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-bold">
                2
              </div>
              <div className="w-20 h-1 bg-gray-200 mx-2"></div>
              <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-bold">
                3
              </div>
            </div>
          </div>

          {/* Personal Info Section */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              👤 Personal Information
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Ash Johnson"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Twitter/X Handle (optional)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-4 text-gray-400">@</span>
                  <input
                    type="text"
                    placeholder="YourHandle"
                    value={twitter}
                    onChange={(e) => setTwitter(e.target.value.replace('@', ''))}
                    className="w-full p-4 pl-8 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Help your audience verify it's really you
                </p>
              </div>
            </div>
          </div>

          {/* Consent Policies Section */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              ⚙️ Content Policies
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Control what your AI twin can and cannot say. These policies are enforced by our AI.
            </p>
            
            <div className="space-y-3 bg-gray-50 p-6 rounded-xl">
              
              <label className="flex items-start gap-4 p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-purple-300 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={allowAds}
                  onChange={(e) => setAllowAds(e.target.checked)}
                  className="mt-1 w-5 h-5 text-purple-500 rounded focus:ring-purple-500"
                />
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">Allow ads & promotions</div>
                  <div className="text-sm text-gray-600">
                    Your twin can read sponsored content and brand deals
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-4 p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-purple-300 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={allowExplainers}
                  onChange={(e) => setAllowExplainers(e.target.checked)}
                  className="mt-1 w-5 h-5 text-purple-500 rounded focus:ring-purple-500"
                />
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">Allow explainer videos</div>
                  <div className="text-sm text-gray-600">
                    Educational content, tutorials, and how-to guides
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-4 p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-purple-300 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={allowPolitics}
                  onChange={(e) => setAllowPolitics(e.target.checked)}
                  className="mt-1 w-5 h-5 text-purple-500 rounded focus:ring-purple-500"
                />
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">Allow political content</div>
                  <div className="text-sm text-gray-600">
                    Political opinions, endorsements, and commentary
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-4 p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-purple-300 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={allowFinancialAdvice}
                  onChange={(e) => setAllowFinancialAdvice(e.target.checked)}
                  className="mt-1 w-5 h-5 text-purple-500 rounded focus:ring-purple-500"
                />
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">Allow financial advice</div>
                  <div className="text-sm text-gray-600">
                    Investment tips, crypto recommendations, trading advice
                  </div>
                </div>
              </label>

            </div>
          </div>

          {/* Terms Agreement */}
          <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <p className="text-sm text-gray-700 leading-relaxed">
              📋 By creating a voice twin, you agree that:
            </p>
            <ul className="text-sm text-gray-600 mt-2 space-y-1 ml-4">
              <li>• You own the rights to your voice</li>
              <li>• Generated content will be cryptographically signed</li>
              <li>• Your policies can be updated anytime in settings</li>
              <li>• All generated audio includes "AI-generated" watermarks</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex-1 px-6 py-4 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={createTwin}
              disabled={loading || !name.trim()}
              className="flex-1 px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                  </svg>
                  Creating...
                </span>
              ) : (
                'Next: Record Voice Samples →'
              )}
            </button>
          </div>

        </div>

        {/* Help Text */}
        <div className="text-center mt-6">
          <p className="text-sm text-gray-500">
            💡 This will take about 12 minutes total. Next step: record 5 voice samples.
          </p>
        </div>

      </div>
    </div>
  )
}