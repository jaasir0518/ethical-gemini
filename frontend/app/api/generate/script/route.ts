import { NextRequest, NextResponse } from 'next/server'
import { generateScriptWithOpenAI } from '@/lib/openai'
import { generateScriptWithGemini } from '@/lib/gemini'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(req: NextRequest) {
  try {
    const { twin_id, prompt, policy, duration = 60 } = await req.json()

    console.log('📝 Generating script for twin:', twin_id, 'Duration:', duration, 'seconds')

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
    
    // Validate duration is within acceptable range
    if (duration < 30 || duration > 300) {
      return NextResponse.json(
        { error: 'Duration must be between 30 and 300 seconds' },
        { status: 400 }
      )
    }

    // Calculate approximate word count needed based on duration
    // Average speaking rate: 130-150 words per minute
    const wordsPerMinute = 140
    const targetWords = Math.ceil((duration / 60) * wordsPerMinute)
    const durationPrompt = `Generate a script that is approximately ${targetWords} words long (for about ${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')} minutes of speaking time). `
    
    // Generate script with fallback chain: OpenAI -> Gemini -> Mock
    let script: string
    
    // Try OpenAI first
    try {
      script = await generateScriptWithOpenAI(durationPrompt + prompt, twinPolicy)
      console.log('✅ Generated script with OpenAI:', script.substring(0, 100))
    } catch (openaiError: any) {
      console.error('❌ OpenAI error:', openaiError.message)
      console.log('⚠️ Falling back to Gemini...')
      
      // Try Gemini as secondary fallback
      try {
        script = await generateScriptWithGemini(durationPrompt + prompt, twinPolicy)
        console.log('✅ Generated script with Gemini:', script.substring(0, 100))
      } catch (geminiError: any) {
        console.error('❌ Gemini error:', geminiError.message)
        console.log('⚠️ Falling back to mock script generation...')
        
        // Final fallback to mock script
        script = generateMockScript(prompt, targetWords)
        console.log('🎭 Generated mock script:', script.substring(0, 100))
      }
    }
    
    console.log('✅ Generated script:', script.substring(0, 100))

    // CRITICAL: Clean script to ensure pure English text for TTS
    // Remove any special unicode characters, keep only ASCII
    script = script
      .replace(/[^\w\s\.\,\!\?\-\:\;\'\"\n]/g, '')  // Remove special chars
      .replace(/\s+/g, ' ')  // Normalize whitespace
      .trim()
    
    console.log('✅ Cleaned script:', script.substring(0, 100))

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
function generateMockScript(prompt: string, targetWords: number = 140): string {
  const baseTemplates = [
    `Welcome! Thanks for using our voice cloning service. Based on your request about "${prompt}", here's what I'd like to share with you today.`,
    `Hello there! I'm excited to tell you about "${prompt}". Let me break this down for you in a simple and clear way.`,
    `Hi everyone! Today I want to discuss "${prompt}". This is an important topic that affects many of us.`,
    `Good day! I'm here to talk about "${prompt}". Let me share some insights with you.`,
    `Welcome back! Today's topic is "${prompt}". I think you'll find this really interesting and valuable.`,
  ]
  
  const expansionPoints = [
    `This is an important topic that deserves our attention. Let me break this down for you in a simple and clear way so you can understand the key points. I believe this information will be valuable and helpful for you.`,
    `This topic is quite interesting and has many aspects worth exploring. I want to make sure you understand all the important details. There are several key points I'd like to highlight for you.`,
    `I think it's crucial to understand the various perspectives on this subject. Let me provide you with some useful information and insights. I hope this helps you gain a better understanding of the topic.`,
    `This subject has been on my mind for quite some time. I believe there are several important aspects we should consider. Understanding this topic can really make a difference in your life.`,
    `There are many fascinating aspects to explore here. I want to make sure you get the most out of this discussion. Let me share what I've learned about this subject.`,
  ]
  
  const closingPoints = [
    `I could continue discussing various aspects of "${prompt}" in more detail. There are many nuances and considerations to explore further. This is a topic that deserves thorough examination and discussion. Thank you for your attention.`,
    `There's much more to explore about "${prompt}", but I hope this gives you a good foundation. Remember that this is a complex subject with many layers. I encourage you to think deeply about what we've discussed today.`,
    `As you can see, "${prompt}" is a multifaceted topic with many important considerations. I'm confident this information will be helpful to you. Feel free to reach out if you have any questions or need further clarification.`,
    `I'm confident this information will be helpful to you in understanding "${prompt}" better. This is just the beginning of what you can learn about this fascinating subject. I hope you found this discussion valuable and informative.`,
    `Thank you for taking the time to learn about "${prompt}" with me today. This is a topic that continues to evolve and develop. I encourage you to stay curious and keep learning more about this important subject.`,
  ]
  
  const randomBase = baseTemplates[Math.floor(Math.random() * baseTemplates.length)]
  const randomExpansion = expansionPoints[Math.floor(Math.random() * expansionPoints.length)]
  const randomClosing = closingPoints[Math.floor(Math.random() * closingPoints.length)]
  
  let script = randomBase + ' ' + randomExpansion + ' ' + randomClosing
  const wordCount = script.split(/\s+/).length
  
  // If still not enough words, repeat the expansion
  if (wordCount < targetWords) {
    const repetitionsNeeded = Math.ceil(targetWords / wordCount)
    let extendedScript = script
    for (let i = 1; i < repetitionsNeeded; i++) {
      extendedScript += ' ' + randomExpansion
    }
    script = extendedScript
  }
  
  return script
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