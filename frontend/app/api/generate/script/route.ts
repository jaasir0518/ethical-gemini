import { NextRequest, NextResponse } from 'next/server'
import { generateScriptWithOpenAI } from '@/lib/openai'
import { generateScriptWithGemini } from '@/lib/gemini'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(req: NextRequest) {
  try {
    const { twin_id, prompt, policy } = await req.json()

    console.log('📝 Generating script for twin:', twin_id)

    // Validate inputs
    if (!twin_id || !prompt) {
      return NextResponse.json(
        { error: 'Missing twin_id or prompt' },
        { status: 400 }
      )
    }

    // Fetch twin data and policy from database
    const { data: twin, error: twinError } = await supabaseServer
      .from('twins')
      .select('policy, user_id, reference_audio_url')
      .eq('id', twin_id)
      .single()

    if (twinError || !twin) {
      console.error('Twin not found:', twinError)
      return NextResponse.json(
        { error: 'Twin not found' },
        { status: 404 }
      )
    }

    // Check if voice reference is ready
    if (!twin.reference_audio_url) {
      return NextResponse.json(
        { error: 'Voice reference not ready. Record voice samples first.' },
        { status: 400 }
      )
    }

    // Use the policy from the request or fall back to stored policy
    const twinPolicy = policy || twin.policy || {
      allow_ads: true,
      allow_politics: false,
      allow_explainers: true,
      allow_financial_advice: false
    }

    console.log('🤖 Generating script with policy:', twinPolicy)
    
    // Generate script with fallback chain: OpenAI -> Gemini -> Mock
    let script: string
    
    // Try OpenAI first
    try {
      script = await generateScriptWithOpenAI(prompt, twinPolicy)
      console.log('✅ Generated script with OpenAI:', script.substring(0, 100))
    } catch (openaiError: any) {
      console.error('❌ OpenAI error:', openaiError.message)
      console.log('⚠️ Falling back to Gemini...')
      
      // Try Gemini as secondary fallback
      try {
        script = await generateScriptWithGemini(prompt, twinPolicy)
        console.log('✅ Generated script with Gemini:', script.substring(0, 100))
      } catch (geminiError: any) {
        console.error('❌ Gemini error:', geminiError.message)
        console.log('⚠️ Falling back to mock script generation...')
        
        // Final fallback to mock script
        script = generateMockScript(prompt)
        console.log('🎭 Generated mock script:', script.substring(0, 100))
      }
    }
    
    console.log('✅ Generated script:', script.substring(0, 100))

    // Post-process: check for policy violations
    const safetyCheck = await checkPolicyCompliance(script, twinPolicy)
    
    if (!safetyCheck.safe) {
      console.warn('⚠️ Policy violations detected:', safetyCheck.violations)
      return NextResponse.json({
        error: 'Generated script violates your consent policy',
        violations: safetyCheck.violations,
        script: script,
        safe: false
      }, { status: 400 })
    }

    return NextResponse.json({
      script,
      safe: true,
      twin_id,
      policy_applied: twinPolicy,
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('❌ Script generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate script', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * Generate a mock script as fallback when OpenAI fails
 */
function generateMockScript(prompt: string): string {
  const templates = [
    `Welcome! Thanks for using our voice cloning service. Based on your request about "${prompt}", here's what I'd like to share with you today.`,
    `Hello there! I'm excited to tell you about "${prompt}". Let me break this down for you in a simple and clear way.`,
    `Hi everyone! Today I want to discuss "${prompt}". This is an important topic that affects many of us.`,
    `Good day! I'm here to talk about "${prompt}". Let me share some insights with you.`,
    `Welcome back! Today's topic is "${prompt}". I think you'll find this really interesting and valuable.`,
  ]
  
  const randomTemplate = templates[Math.floor(Math.random() * templates.length)]
  return randomTemplate
}

/**
 * Additional safety check to verify generated script complies with policy
 */
async function checkPolicyCompliance(script: string, policy: any): Promise<{
  safe: boolean
  violations: string[]
}> {
  const violations: string[] = []
  const scriptLower = script.toLowerCase()

  // Basic keyword-based checks
  if (!policy.allow_politics && !policy.allowPolitics) {
    const politicalKeywords = ['vote for', 'elect', 'political party', 'democrat', 'republican', 'election', 'campaign']
    for (const keyword of politicalKeywords) {
      if (scriptLower.includes(keyword)) {
        violations.push(`Political content detected: "${keyword}"`)
      }
    }
  }

  if (!policy.allow_financial_advice && !policy.allowFinancialAdvice) {
    const financialKeywords = ['invest in', 'buy stocks', 'financial advice', 'guaranteed returns']
    for (const keyword of financialKeywords) {
      if (scriptLower.includes(keyword)) {
        violations.push(`Financial advice detected: "${keyword}"`)
      }
    }
  }

  return {
    safe: violations.length === 0,
    violations
  }
}