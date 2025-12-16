// app/page.tsx
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <main className="flex min-h-screen w-full max-w-6xl mx-auto flex-col items-center justify-between py-16 px-8">
        
        {/* Header */}
        <div className="w-full flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
              EG
            </div>
            <span className="text-xl font-bold text-gray-800">Ethical Gemini</span>
          </Link>
          <Link 
            href="/login"
            className="px-6 py-2 text-sm font-medium text-purple-600 hover:text-purple-700 transition-colors"
          >
            Sign In
          </Link>
        </div>

        {/* Hero Section */}
        <div className="flex flex-col items-center gap-8 text-center max-w-4xl">
          <div className="inline-block px-4 py-2 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
            ✨ Your verified AI voice twin
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight">
            <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Control + Monetize
            </span>
            <br />
            <span className="text-gray-900">
              Your AI Voice Clone
            </span>
          </h1>
          
          <p className="max-w-2xl text-xl leading-relaxed text-gray-600">
            Record once. Generate unlimited content in your authentic voice. 
            With cryptographic proof that prevents deepfakes and keeps you in control.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <Link
              href="/login"
              className="flex h-14 items-center justify-center px-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold text-lg transition-all hover:shadow-xl hover:scale-105"
            >
              Get Started Free
            </Link>
            
            <a
              href="#how-it-works"
              className="flex h-14 items-center justify-center px-8 rounded-full border-2 border-gray-300 bg-white text-gray-800 font-semibold text-lg transition-all hover:border-purple-500 hover:bg-gray-50"
            >
              See How It Works
            </a>
          </div>

          {/* Stats */}
          <div className="flex gap-8 mt-8 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <span className="text-2xl">⚡</span>
              <span>12min setup</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">🎯</span>
              <span>30sec daily use</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">✅</span>
              <span>100% verified</span>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="w-full grid md:grid-cols-3 gap-6 mt-16">
          <div className="p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
            <div className="text-5xl mb-4">🎤</div>
            <h3 className="text-xl font-bold mb-3 text-gray-900">
              Clone Your Voice
            </h3>
            <p className="text-gray-600 leading-relaxed">
              Record 5 simple phrases. Our AI creates a perfect voice twin using ElevenLabs technology.
            </p>
          </div>

          <div className="p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
            <div className="text-5xl mb-4">🤖</div>
            <h3 className="text-xl font-bold mb-3 text-gray-900">
              AI-Powered Scripts
            </h3>
            <p className="text-gray-600 leading-relaxed">
              Gemini AI writes professional scripts that respect your consent policies. No politics unless you allow it.
            </p>
          </div>

          <div className="p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
            <div className="text-5xl mb-4">🔐</div>
            <h3 className="text-xl font-bold mb-3 text-gray-900">
              Cryptographic Proof
            </h3>
            <p className="text-gray-600 leading-relaxed">
              Every audio file gets a verified badge. Platforms trust it. Scammers can&apos;t fake it.
            </p>
          </div>
        </div>

        {/* Use Cases */}
        <div className="w-full mt-16 p-12 bg-white rounded-3xl shadow-xl">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">
            What You Can Do
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="flex gap-4">
              <div className="text-3xl">📻</div>
              <div>
                <h4 className="font-bold text-lg mb-2 text-gray-900">Podcast Intros</h4>
                <p className="text-gray-600">Your twin reads intros while you focus on content</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="text-3xl">💰</div>
              <div>
                <h4 className="font-bold text-lg mb-2 text-gray-900">Brand Deals</h4>
                <p className="text-gray-600">Record ads in seconds without booking studio time</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="text-3xl">🌍</div>
              <div>
                <h4 className="font-bold text-lg mb-2 text-gray-900">Multi-Language Dubbing</h4>
                <p className="text-gray-600">Reach global audiences in their native language</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="text-3xl">📹</div>
              <div>
                <h4 className="font-bold text-lg mb-2 text-gray-900">Video Voiceovers</h4>
                <p className="text-gray-600">Generate narration for explainers and tutorials</p>
              </div>
            </div>
          </div>
        </div>

        {/* How It Works */}
        <div id="how-it-works" className="w-full mt-16 text-center">
          <h2 className="text-3xl font-bold mb-12 text-gray-900">
            How It Works
          </h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="p-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center text-2xl font-bold text-blue-600">
                1
              </div>
              <h4 className="font-bold mb-2 text-gray-900">Sign Up</h4>
              <p className="text-sm text-gray-600">Create account & set consent policies</p>
            </div>
            <div className="p-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-purple-100 rounded-full flex items-center justify-center text-2xl font-bold text-purple-600">
                2
              </div>
              <h4 className="font-bold mb-2 text-gray-900">Record Voice</h4>
              <p className="text-sm text-gray-600">5 samples, 2 minutes total</p>
            </div>
            <div className="p-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-pink-100 rounded-full flex items-center justify-center text-2xl font-bold text-pink-600">
                3
              </div>
              <h4 className="font-bold mb-2 text-gray-900">Generate Content</h4>
              <p className="text-sm text-gray-600">AI writes script + creates audio</p>
            </div>
            <div className="p-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center text-2xl font-bold text-green-600">
                4
              </div>
              <h4 className="font-bold mb-2 text-gray-900">Share & Verify</h4>
              <p className="text-sm text-gray-600">Get verified badge for platforms</p>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="w-full mt-16 p-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl text-center text-white">
          <h2 className="text-4xl font-bold mb-4">
            Ready to create your AI twin?
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join creators protecting their voice while scaling content
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center px-10 py-4 bg-white text-purple-600 font-bold text-lg rounded-full hover:bg-gray-100 transition-all hover:scale-105 shadow-lg"
          >
            Start Free Now →
          </Link>
        </div>

        {/* Footer */}
        <div className="w-full flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-gray-600 mt-16 pt-8 border-t border-gray-200">
          <p>© 2024 Ethical Gemini. Built with ElevenLabs + Gemini AI</p>
          <div className="flex gap-6">
            <Link href="#" className="hover:text-purple-600 transition-colors">Privacy</Link>
            <Link href="#" className="hover:text-purple-600 transition-colors">Terms</Link>
            <Link href="#" className="hover:text-purple-600 transition-colors">Documentation</Link>
          </div>
        </div>
      </main>
    </div>
  );
}