// Test file to verify all API endpoints are working
const BASE_URL = 'http://localhost:3000'
const { createClient } = require('@supabase/supabase-js')
const crypto = require('crypto')

// Load environment variables
require('dotenv').config({ path: '.env.local' })

// Create Supabase client with service role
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

// Generate a valid UUID v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// Helper function to make requests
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
      headers: Object.fromEntries(response.headers.entries()),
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

// Setup test data in database
async function setupTestData() {
  console.log('\n--- Setting up test data ---')

  try {
    // Generate proper UUIDs
    testUserId = generateUUID()
    testTwinId = generateUUID()

    // First, create a test user in auth.users table
    testUserEmail = `test-${Date.now()}@example.com`
    testUserPassword = 'TempPassword123!'

    const { data: userData, error: userError } = await supabase.auth.admin.createUser({
      email: testUserEmail,
      password: testUserPassword,
      email_confirm: true,
    })

    if (userError) {
      console.log('Note: Could not create test user via auth admin:', userError.message)
      // Fallback: try to use the test user ID we generated
      console.log('Attempting to create twin anyway with test user ID...')
    } else if (userData?.user?.id) {
      testUserId = userData.user.id
      console.log('Created test user:', testUserId)
    }

    // Create test twin with service role
    const { data: twinData, error: twinError } = await supabase
      .from('twins')
      .insert([
        {
          id: testTwinId,
          user_id: testUserId,
          voice_id: 'test-voice-id-12345',
        },
      ])
      .select()

    if (twinError) {
      console.error('Failed to create test twin:', twinError.message)
    } else {
      console.log('Created test twin:', testTwinId)
    }

    // Now sign in to get an auth token for API calls that require authentication
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: testUserEmail,
      password: testUserPassword,
    })

    if (signInError) {
      console.log('Could not sign in test user:', signInError.message)
    } else if (signInData?.session?.access_token) {
      testAuthToken = signInData.session.access_token
      console.log('Got auth token for test user')
    }

    // Verify twin was created by querying with service role
    const { data: verifyData, error: verifyError } = await supabase
      .from('twins')
      .select('id, user_id, voice_id')
      .eq('id', testTwinId)
      .single()

    if (verifyError) {
      console.log('Verification failed:', verifyError.message)
    } else {
      console.log('✓ Twin verified in database:', verifyData)
    }

    console.log('Test user ID:', testUserId)
    console.log('Test twin ID:', testTwinId)
    
    return true
  } catch (error) {
    console.error('Error setting up test data:', error.message)
    // Continue with tests anyway
    return true
  }
}

// Cleanup test data
async function cleanupTestData() {
  console.log('\n--- Cleaning up test data ---')

  try {
    if (testTwinId) {
      const { error } = await supabase
        .from('twins')
        .delete()
        .eq('id', testTwinId)

      if (error) {
        console.log('Warning: Failed to delete test twin:', error.message)
      } else {
        console.log('Deleted test twin:', testTwinId)
      }
    }

    // Note: Don't delete the user as it may have RLS policies preventing deletion
    console.log('Test cleanup complete')
  } catch (error) {
    console.log('Warning during cleanup:', error.message)
  }
}

// Test function for each API
async function testGenerateScript() {
  console.log('\n--- Testing Generate Script API ---')
  console.log('POST /api/generate/script')

  const response = await makeRequest('/api/generate/script', 'POST', {
    twin_id: testTwinId,
    prompt: 'Generate a greeting script',
  })

  console.log('Status:', response.status)
  if (response.error) {
    console.log('Request Error:', response.error)
  } else if (response.data?.error) {
    console.log('API Error:', response.data.error)
  } else {
    console.log('Response:', JSON.stringify(response.data, null, 2))
  }
  return response.ok
}

async function testGenerateAudio() {
  console.log('\n--- Testing Generate Audio API ---')
  console.log('POST /api/generate/audio')

  const response = await makeRequest('/api/generate/audio', 'POST', {
    twin_id: testTwinId,
    script: 'Hello, this is a test audio generation.',
  })

  console.log('Status:', response.status)
  if (response.error) {
    console.log('Request Error:', response.error)
  } else if (response.data?.error) {
    console.log('API Error:', response.data.error)
  } else {
    console.log('Response:', JSON.stringify(response.data, null, 2))
  }
  return response.ok
}

async function testCreateVoice() {
  console.log('\n--- Testing Create Voice API ---')
  console.log('POST /api/elevenlabs/create-voice')

  // Note: This endpoint requires authentication and FormData with audio files
  // Skip this test in Node.js environment as FormData handling is complex
  console.log('Status: 501 (skipped in Node.js test environment)')
  console.log('Note: This test requires browser environment or proper audio file setup')
  return false  // Mark as failed since we can't properly test it in Node.js
}

async function testTwinKeys() {
  console.log('\n--- Testing Twin Keys API ---')
  console.log('POST /api/twins/[id]/keys')

  const response = await makeRequest(`/api/twins/${testTwinId}/keys`, 'POST', {})

  console.log('Status:', response.status)
  if (response.error) {
    console.log('Request Error:', response.error)
  } else if (response.data?.error) {
    console.log('API Error:', response.data.error)
  } else {
    console.log('Response:', JSON.stringify(response.data, null, 2))
  }
  return response.ok
}

// Run all tests
async function runAllTests() {
  console.log('='.repeat(60))
  console.log('API ENDPOINT TESTS')
  console.log('='.repeat(60))
  console.log(`Testing against: ${BASE_URL}`)
  console.log('='.repeat(60))

  // Setup test data first
  const setupSuccess = await setupTestData()
  if (!setupSuccess) {
    console.log('\n⚠️  Warning: Test data setup failed, but continuing with tests...')
  }

  const results = {}

  results['Generate Script'] = await testGenerateScript()
  results['Generate Audio'] = await testGenerateAudio()
  results['Create Voice'] = await testCreateVoice()
  results['Twin Keys'] = await testTwinKeys()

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

  // Cleanup
  await cleanupTestData()

  // Exit with appropriate code
  process.exit(failCount > 0 ? 1 : 0)
}

// Run tests if this file is executed directly
if (typeof require !== 'undefined' && require.main === module) {
  runAllTests().catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
}

module.exports = {
  testGenerateScript,
  testGenerateAudio,
  testCreateVoice,
  testTwinKeys,
  runAllTests,
}
