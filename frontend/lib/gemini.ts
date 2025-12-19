// lib/gemini.ts
import { GoogleGenerativeAI } from '@google/generative-ai'

export const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!)

/**
 * Generate script using Gemini API
 */
export async function generateScriptWithGemini(prompt: string, policy: any): Promise<string> {
  try {
    console.log('🤖 Initializing Gemini model...')
    console.log('API Key present:', !!process.env.GOOGLE_GENERATIVE_AI_API_KEY)
    
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 500,
      }
    })

    const systemPrompt = buildSystemPrompt(prompt, policy)
    console.log('📤 Sending request to Gemini...')
    
    const result = await model.generateContent(systemPrompt)
    const response = result.response
    const text = response.text()
    
    console.log('✅ Gemini response received:', text.substring(0, 100))
    return text
  } catch (error: any) {
    console.error('❌ Gemini API error:', error.message)
    console.error('Error details:', error)
    throw new Error(`Gemini API failed: ${error.message}`)
  }
}


function buildSystemPrompt(userPrompt: string, policy: any): string {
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

LANGUAGE REQUIREMENT: Generate ONLY in English. No other languages allowed.

STRICT CONSENT POLICY - YOU MUST FOLLOW THESE RULES:
${allowedTopics.length > 0 ? `✅ ALLOWED: ${allowedTopics.join(', ')}` : ''}
${forbiddenTopics.length > 0 ? `❌ FORBIDDEN: ${forbiddenTopics.join(', ')}` : ''}

ADDITIONAL RULES:
- Never include hate speech, discrimination, or harmful content
- Keep language appropriate and professional
- If the request violates the policy, politely explain why you cannot fulfill it
- Write in a conversational, natural tone suitable for audio
- Do not use special characters, unicode, or formatting that won't translate to speech
- Use only standard ASCII characters and basic punctuation (. , ! ? - : ; ' ")
- Generate ONLY English text - no other languages

USER REQUEST: "${userPrompt}"

Generate a script that fulfills this request while respecting all policy constraints. If the request violates policy, respond with: "I cannot generate this content as it violates the consent policy: [specific reason]"

SCRIPT:`
}