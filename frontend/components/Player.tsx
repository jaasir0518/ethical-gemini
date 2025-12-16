'use client'
import { useState } from 'react'

interface PlayerProps {
  audioUrl: string
  manifest: any
  signature: string
  twinId?: string
  creatorHandle?: string
}

export default function Player({ 
  audioUrl, 
  manifest, 
  signature,
  twinId,
  creatorHandle 
}: PlayerProps) {
  const [verified, setVerified] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)
  const [verificationDetails, setVerificationDetails] = useState<any>(null)

  const verify = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          manifest, 
          signature, 
          audio_hash: manifest.audio_hash 
        })
      })
      const result = await res.json()
      setVerified(result.authorized)
      setVerificationDetails(result)
    } catch (error) {
      console.error('Verification failed:', error)
      setVerified(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6 border-2 rounded-xl bg-white shadow-lg">
      {/* Audio Player Section */}
      <div className="flex items-center gap-4 mb-6">
        <audio 
          controls 
          src={audioUrl} 
          className="flex-1 h-12"
          style={{ width: '100%' }}
        />
        <button
          onClick={verify}
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold rounded-lg hover:from-blue-600 hover:to-purple-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {loading ? '🔍 Verifying...' : '🔍 Verify'}
        </button>
      </div>

      {/* Verification Status */}
      {verified === null ? (
        <div className="flex items-center gap-2 text-gray-500 text-sm">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Click Verify to check authenticity</span>
        </div>
      ) : verified ? (
        <div className="space-y-3">
          {/* Success Badge */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-green-600 font-bold text-lg">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Verified AI Twin
            </div>
            <span className="px-4 py-1.5 bg-green-100 text-green-800 rounded-full text-sm font-bold border-2 border-green-300">
              ✓ AUTHENTIC
            </span>
          </div>

          {/* Details */}
          <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 space-y-2">
            {twinId && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-green-900">Twin ID:</span>
                <span className="text-green-700 font-mono">{twinId}</span>
              </div>
            )}
            {creatorHandle && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-green-900">Creator:</span>
                <span className="text-green-700">{creatorHandle}</span>
              </div>
            )}
            {verificationDetails?.verified_at && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-green-900">Verified:</span>
                <span className="text-green-700">
                  {new Date(verificationDetails.verified_at).toLocaleString()}
                </span>
              </div>
            )}
            <div className="pt-2 border-t border-green-300">
              <p className="text-xs text-green-700">
                This audio is cryptographically signed and verified by Ethical Gemini. 
                Safe for platforms, advertisers, and audiences.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Failed Badge */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-red-600 font-bold text-lg">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              Failed Verification
            </div>
            <span className="px-4 py-1.5 bg-red-100 text-red-800 rounded-full text-sm font-bold border-2 border-red-300">
              ✗ UNVERIFIED
            </span>
          </div>

          {/* Warning */}
          <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 space-y-2">
            <p className="text-sm text-red-900 font-semibold">
              ⚠️ This audio could not be verified
            </p>
            <p className="text-xs text-red-700">
              The signature is invalid or the audio has been tampered with. 
              Do not trust this content as an authorized AI twin.
            </p>
          </div>
        </div>
      )}

      {/* Manifest Info (collapsible) */}
      {manifest && (
        <details className="mt-6 text-xs">
          <summary className="cursor-pointer text-gray-600 hover:text-gray-900 font-medium">
            Technical Details
          </summary>
          <pre className="mt-2 p-3 bg-gray-100 rounded text-gray-700 overflow-x-auto">
            {JSON.stringify(manifest, null, 2)}
          </pre>
        </details>
      )}
    </div>
  )
}