// lib/openai.ts
import OpenAI from 'openai'

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

/**
 * Generate script using OpenAI API with fallback to mock script
 */
export async function generateScriptWithOpenAI(prompt: string, policy: any): Promise<string> {
  try {
    console.log('🤖 Initializing OpenAI model...')
    console.log('API Key present:', !!process.env.OPENAI_API_KEY)
    
    const systemPrompt = buildSystemPrompt(prompt, policy)
    console.log('📤 Sending request to OpenAI...')
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 500,
    })

    const text = response.choices[0]?.message?.content || ''
    
    if (!text) {
      throw new Error('No content in OpenAI response')
    }
    
    console.log('✅ OpenAI response received:', text.substring(0, 100))
    return text
  } catch (error: any) {
    console.error('❌ OpenAI API error:', error.message)
    console.error('Error details:', error)
    console.warn('⚠️ Falling back to mock script generation...')
    
    // Fallback to mock script if OpenAI fails
    return generateMockScript(prompt, policy)
  }
}

/**
 * Generate a mock script when API fails
 */
function generateMockScript(prompt: string, policy: any): string {
  console.log('🎭 Generating mock script as fallback...')
  
  const mockScripts = [
    `Hello! I'm your AI voice twin. ${prompt.substring(0, 50)}... This is a demonstration of what your cloned voice can do. You can use this to create engaging content for your audience.`,
    `Welcome! Thanks for using our voice cloning service. Based on your request about "${prompt.substring(0, 40)}...", here's a sample script. Feel free to edit this to match your needs perfectly.`,
    `Hi there! This is your AI voice twin speaking. Your prompt was: "${prompt.substring(0, 45)}..." I've generated this sample script to show you the capabilities. You can customize it further.`,
    `Greetings! I'm demonstrating your cloned voice. You asked for: "${prompt.substring(0, 40)}..." This mock script shows how your voice twin can deliver your message naturally and professionally.`,
    `Hello everyone! This is a voice clone demonstration. The request was about "${prompt.substring(0, 35)}..." This sample script illustrates the quality and naturalness of the voice cloning technology.`,
  ]
  
  // Select a random mock script
  const mockScript = mockScripts[Math.floor(Math.random() * mockScripts.length)]
  
  console.log('✅ Mock script generated:', mockScript.substring(0, 100))
  return mockScript
}


function buildSystemPrompt(_userPrompt: string, policy: any): string {
  const allowedTopics = []
  const forbiddenTopics = []

  // Handle both camelCase and snake_case policy keys
  const allowAds = policy.allow_ads || policy.allowAds
  const allowPolitics = policy.allow_politics || policy.allowPolitics
  const allowExplainers = policy.allow_explainers || policy.allowExplainers
  const allowFinancialAdvice = policy.allow_financial_advice || policy.allowFinancialAdvice

  if (allowAds) allowedTopics.push('advertisements and promotions')
  if (allowPolitics) allowedTopics.push('political content')
  if (!allowPolitics) forbiddenTopics.push('political endorsements or commentary')
  if (allowExplainers) allowedTopics.push('educational explainer content')
  if (!allowFinancialAdvice) forbiddenTopics.push('financial advice or investment recommendations')

  return `You are a verified AI voice twin assistant. Your role is to generate natural, conversational scripts that will be spoken by an AI-cloned voice.

STRICT CONSENT POLICY - YOU MUST FOLLOW THESE RULES:
${allowedTopics.length > 0 ? `✅ ALLOWED: ${allowedTopics.join(', ')}` : ''}
${forbiddenTopics.length > 0 ? `❌ FORBIDDEN: ${forbiddenTopics.join(', ')}` : ''}

ADDITIONAL RULES:
- Never include hate speech, discrimination, or harmful content
- Keep language appropriate and professional
- If the request violates the policy, politely explain why you cannot fulfill it
- Scripts should be 30-60 seconds when spoken (roughly 75-150 words)
- Write in a conversational, natural tone suitable for audio
- Do not use special characters or formatting that won't translate to speech

Generate a script that fulfills the user's request while respecting all policy constraints. If the request violates policy, respond with: "I cannot generate this content as it violates the consent policy: [specific reason]"`
}
