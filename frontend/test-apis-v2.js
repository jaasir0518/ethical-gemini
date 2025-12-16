// Improved test script for Ethical Gemini APIs
const BASE_URL = 'http://localhost:3000'
const { createClient } = require('@supabase/supabase-js')
const crypto = require('crypto')

require('dotenv').config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
)

let testAuthToken = null
let testUserId = null
let testTwinId = null
let testUserEmail = null
let testUserPassword = null

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

async function makeRequest(endpoint, method = 'POST', body = null, includeAuth = false) {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    }

    if (includeAuth && testAuthToken) {
      options.headers['Authorization'] = `Bearer ${testAuthToken}`
    }

    if (body) {
      options.body = JSON.stringify(body)
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, options)
    const data = await response.json()

    return {
      status: response.status,
      ok: response.ok,
      data,
    }
  } catch (error) {
    console.error('Request error:', error.message)
    return {
      status: null,
      ok: false,
      error: error.message,
      data: null,
    }
  }
}

async function setupTestData() {
  console.log('\n--- Setting up test data ---')

  try {
    testUserEmail = `test-${Date.now()}@example.com`
    testUserPassword = 'TempPassword123!'

    const { data: userData, error: userError } = await supabase.auth.admin.createUser({
      email: testUserEmail,
      password: testUserPassword,
      email_confirm: true,
    })

    if (userError) {
      console.error('Failed to create test user:', userError.message)
      return false
    }

    testUserId = userData.user.id
    console.log('✓ Test user created:', testUserId)

    // Create test twin without voice_id (voice creation will be tested separately)
    testTwinId = generateUUID()
    const { data: twinData, error: twinError } = await supabase
      .from('twins')
      .insert([
        {
          id: testTwinId,
          user_id: testUserId,
          name: 'Test Twin',
          policy: {
            allow_ads: true,
            allow_politics: false,
            allow_explainers: true,
            allow_financial_advice: false,
          },
        },
      ])
      .select()

    if (twinError) {
      console.error('Failed to create test twin:', twinError.message)
      return false
    }

    console.log('✓ Test twin created:', testTwinId)

    // Sign in to get auth token
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: testUserEmail,
      password: testUserPassword,
    })

    if (signInError) {
      console.error('Failed to sign in:', signInError.message)
      return false
    }

    testAuthToken = signInData.session.access_token
    console.log('✓ Auth token obtained')

    return true
  } catch (error) {
    console.error('Setup error:', error.message)
    return false
  }
}

async function testTwinKeys() {
  console.log('\n--- Testing Twin Keys API ---')
  console.log('POST /api/twins/[id]/keys')

  const response = await makeRequest(`/api/twins/${testTwinId}/keys`, 'POST', {}, true)

  console.log('Status:', response.status)
  if (response.data?.error) {
    console.log('Error:', response.data.error)
    return false
  } else {
    console.log('Response:', JSON.stringify(response.data, null, 2))
    return response.ok
  }
}

async function testGenerateScript() {
  console.log('\n--- Testing Generate Script API ---')
  console.log('POST /api/generate/script')

  const response = await makeRequest('/api/generate/script', 'POST', {
    twin_id: testTwinId,
    prompt: 'Generate a greeting script for my audience',
  }, true)

  console.log('Status:', response.status)
  if (response.data?.error) {
    console.log('Error:', response.data.error)
    console.log('Details:', response.data.details)
    return false
  } else {
    console.log('Response:', JSON.stringify(response.data, null, 2))
    return response.ok
  }
}

async function testGenerateAudio() {
  console.log('\n--- Testing Generate Audio API ---')
  console.log('POST /api/generate/audio')
  console.log('Note: Skipped - requires voice_id from completed voice creation')
  console.log('Status: 501 (skipped - voice not created yet)')
  return false  // Expected to fail since no voice_id
}

async function testVerify() {
  console.log('\n--- Testing Verify API ---')
  console.log('POST /api/verify')

  // Create a test manifest
  const manifest = {
    audio_hash: 'test-hash-123',
    twin_id: testTwinId,
    script_hash: 'script-hash-456',
    timestamp: new Date().toISOString(),
    policy_version: 1,
  }

  const response = await makeRequest('/api/verify', 'POST', {
    manifest,
    signature: 'test-signature',
    twin_id: testTwinId,
  })

  console.log('Status:', response.status)
  if (response.data?.error) {
    console.log('Error:', response.data.error)
    return false
  } else {
    console.log('Response:', JSON.stringify(response.data, null, 2))
    return response.ok || response.status === 404 // 404 is expected for invalid signature
  }
}

async function cleanupTestData() {
  console.log('\n--- Cleaning up test data ---')

  try {
    if (testTwinId) {
      await supabase.from('twins').delete().eq('id', testTwinId)
      console.log('✓ Test twin deleted')
    }

    console.log('✓ Cleanup complete')
  } catch (error) {
    console.error('Cleanup error:', error.message)
  }
}

async function runAllTests() {
  console.log('='.repeat(60))
  console.log('ETHICAL GEMINI API TESTS')
  console.log('='.repeat(60))
  console.log(`Testing against: ${BASE_URL}`)
  console.log('='.repeat(60))

  const setupSuccess = await setupTestData()
  if (!setupSuccess) {
    console.log('\n✗ Setup failed, cannot continue')
    process.exit(1)
  }

  const results = {}

  results['Twin Keys'] = await testTwinKeys()
  results['Generate Script'] = await testGenerateScript()
  results['Generate Audio'] = await testGenerateAudio()
  results['Verify'] = await testVerify()

  // Print summary
  console.log('\n' + '='.repeat(60))
  console.log('TEST SUMMARY')
  console.log('='.repeat(60))

  let passCount = 0
  let failCount = 0

  for (const [name, passed] of Object.entries(results)) {
    const status = passed ? '✓ PASS' : '✗ FAIL'
    console.log(`${status}: ${name}`)
    if (passed) passCount++
    else failCount++
  }

  console.log('='.repeat(60))
  console.log(`Total: ${passCount} passed, ${failCount} failed`)
  console.log('='.repeat(60))

  await cleanupTestData()

  process.exit(failCount > 0 ? 1 : 0)
}

runAllTests().catch((error) => {
  console.error('Fatal error:', error)
  process.exit(1)
})
