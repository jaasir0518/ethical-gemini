/**
 * Frontend Voice Generation Test Suite
 * Tests the complete flow: script generation -> audio generation
 */

const BASE_URL = 'http://localhost:3000';
const API_SCRIPT_URL = `${BASE_URL}/api/generate/script`;
const API_AUDIO_URL = `${BASE_URL}/api/generate/audio`;

// Test data
const TEST_TWIN_ID = 'test-twin-123';
const TEST_PROMPTS = [
  'Create a greeting for my YouTube video',
  'Generate a podcast intro about artificial intelligence',
  'Write a product announcement for a new tech gadget',
];

const TEST_DURATIONS = [30, 60, 120, 300];

/**
 * Test 1: Script generation with valid prompt
 */
async function testScriptGeneration() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 1: Script Generation with Valid Prompt');
  console.log('='.repeat(60));

  try {
    const prompt = TEST_PROMPTS[0];
    const duration = 60;

    console.log(`Prompt: "${prompt}"`);
    console.log(`Duration: ${duration}s`);

    const response = await fetch(API_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        twin_id: TEST_TWIN_ID,
        prompt,
        duration,
      }),
    });

    console.log(`Status: ${response.status}`);

    if (response.ok) {
      const data = await response.json();
      console.log(`Script generated: ${data.script.substring(0, 100)}...`);
      console.log('✅ PASS: Script generated successfully');
      return { pass: true, script: data.script };
    } else {
      const error = await response.json();
      console.log(`Error: ${error.error}`);
      console.log('❌ FAIL: Script generation failed');
      return { pass: false };
    }
  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    return { pass: false };
  }
}

/**
 * Test 2: Script generation with empty prompt
 */
async function testEmptyPrompt() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 2: Script Generation with Empty Prompt');
  console.log('='.repeat(60));

  try {
    const response = await fetch(API_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        twin_id: TEST_TWIN_ID,
        prompt: '',
        duration: 60,
      }),
    });

    console.log(`Status: ${response.status}`);

    if (response.status === 400) {
      const error = await response.json();
      console.log(`Error: ${error.error}`);
      console.log('✅ PASS: Correctly rejected empty prompt');
      return { pass: true };
    } else {
      console.log('❌ FAIL: Should have rejected empty prompt');
      return { pass: false };
    }
  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    return { pass: false };
  }
}

/**
 * Test 3: Script generation with invalid duration
 */
async function testInvalidDuration() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 3: Script Generation with Invalid Duration');
  console.log('='.repeat(60));

  try {
    const response = await fetch(API_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        twin_id: TEST_TWIN_ID,
        prompt: 'Test prompt',
        duration: 10, // Too short
      }),
    });

    console.log(`Status: ${response.status}`);

    if (response.status === 400) {
      const error = await response.json();
      console.log(`Error: ${error.error}`);
      console.log('✅ PASS: Correctly rejected invalid duration');
      return { pass: true };
    } else {
      console.log('❌ FAIL: Should have rejected invalid duration');
      return { pass: false };
    }
  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    return { pass: false };
  }
}

/**
 * Test 4: Script generation with missing twin_id
 */
async function testMissingTwinId() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 4: Script Generation with Missing Twin ID');
  console.log('='.repeat(60));

  try {
    const response = await fetch(API_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Test prompt',
        duration: 60,
      }),
    });

    console.log(`Status: ${response.status}`);

    if (response.status === 400) {
      const error = await response.json();
      console.log(`Error: ${error.error}`);
      console.log('✅ PASS: Correctly rejected missing twin_id');
      return { pass: true };
    } else {
      console.log('❌ FAIL: Should have rejected missing twin_id');
      return { pass: false };
    }
  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    return { pass: false };
  }
}

/**
 * Test 5: Audio generation with valid script
 */
async function testAudioGeneration() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 5: Audio Generation with Valid Script');
  console.log('='.repeat(60));

  try {
    const script = 'Hello world this is a test audio generation';
    const duration = 60;

    console.log(`Script: "${script}"`);
    console.log(`Duration: ${duration}s`);

    const response = await fetch(API_AUDIO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        twin_id: TEST_TWIN_ID,
        script,
        duration,
      }),
    });

    console.log(`Status: ${response.status}`);

    if (response.ok) {
      const data = await response.json();
      console.log(`Audio URL: ${data.audio_url}`);
      console.log('✅ PASS: Audio generated successfully');
      return { pass: true, audioUrl: data.audio_url };
    } else {
      const error = await response.json();
      console.log(`Error: ${error.error}`);
      console.log('❌ FAIL: Audio generation failed');
      return { pass: false };
    }
  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    return { pass: false };
  }
}

/**
 * Test 6: Audio generation with empty script
 */
async function testAudioEmptyScript() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 6: Audio Generation with Empty Script');
  console.log('='.repeat(60));

  try {
    const response = await fetch(API_AUDIO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        twin_id: TEST_TWIN_ID,
        script: '',
        duration: 60,
      }),
    });

    console.log(`Status: ${response.status}`);

    if (response.status === 400) {
      const error = await response.json();
      console.log(`Error: ${error.error}`);
      console.log('✅ PASS: Correctly rejected empty script');
      return { pass: true };
    } else {
      console.log('❌ FAIL: Should have rejected empty script');
      return { pass: false };
    }
  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    return { pass: false };
  }
}

/**
 * Test 7: Audio generation with invalid duration
 */
async function testAudioInvalidDuration() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 7: Audio Generation with Invalid Duration');
  console.log('='.repeat(60));

  try {
    const response = await fetch(API_AUDIO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        twin_id: TEST_TWIN_ID,
        script: 'Test script',
        duration: 400, // Too long
      }),
    });

    console.log(`Status: ${response.status}`);

    if (response.status === 400) {
      const error = await response.json();
      console.log(`Error: ${error.error}`);
      console.log('✅ PASS: Correctly rejected invalid duration');
      return { pass: true };
    } else {
      console.log('❌ FAIL: Should have rejected invalid duration');
      return { pass: false };
    }
  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    return { pass: false };
  }
}

/**
 * Test 8: Duration range validation
 */
async function testDurationRange() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 8: Duration Range Validation');
  console.log('='.repeat(60));

  const validDurations = [30, 60, 120, 300];
  const invalidDurations = [0, 10, 20, 400, 500];

  console.log(`Valid durations: ${validDurations.join(', ')}`);
  console.log(`Invalid durations: ${invalidDurations.join(', ')}`);

  let allPassed = true;

  // Test valid durations
  for (const duration of validDurations) {
    try {
      const response = await fetch(API_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          twin_id: TEST_TWIN_ID,
          prompt: 'Test prompt',
          duration,
        }),
      });

      if (response.status !== 400) {
        console.log(`✓ Duration ${duration}s accepted`);
      } else {
        console.log(`✗ Duration ${duration}s rejected (should be valid)`);
        allPassed = false;
      }
    } catch (error) {
      console.log(`✗ Error testing duration ${duration}s: ${error.message}`);
      allPassed = false;
    }
  }

  // Test invalid durations
  for (const duration of invalidDurations) {
    try {
      const response = await fetch(API_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          twin_id: TEST_TWIN_ID,
          prompt: 'Test prompt',
          duration,
        }),
      });

      if (response.status === 400) {
        console.log(`✓ Duration ${duration}s rejected`);
      } else {
        console.log(`✗ Duration ${duration}s accepted (should be invalid)`);
        allPassed = false;
      }
    } catch (error) {
      console.log(`✗ Error testing duration ${duration}s: ${error.message}`);
      allPassed = false;
    }
  }

  if (allPassed) {
    console.log('✅ PASS: All duration validations correct');
    return { pass: true };
  } else {
    console.log('❌ FAIL: Some duration validations failed');
    return { pass: false };
  }
}

/**
 * Run all tests
 */
async function runAllTests() {
  console.log('\n' + '='.repeat(60));
  console.log('FRONTEND VOICE GENERATION TEST SUITE');
  console.log('='.repeat(60));
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Time: ${new Date().toISOString()}`);

  const tests = [
    { name: 'Script Generation (Valid)', fn: testScriptGeneration },
    { name: 'Script Generation (Empty Prompt)', fn: testEmptyPrompt },
    { name: 'Script Generation (Invalid Duration)', fn: testInvalidDuration },
    { name: 'Script Generation (Missing Twin ID)', fn: testMissingTwinId },
    { name: 'Audio Generation (Valid)', fn: testAudioGeneration },
    { name: 'Audio Generation (Empty Script)', fn: testAudioEmptyScript },
    { name: 'Audio Generation (Invalid Duration)', fn: testAudioInvalidDuration },
    { name: 'Duration Range Validation', fn: testDurationRange },
  ];

  const results = [];

  for (const test of tests) {
    try {
      const result = await test.fn();
      results.push({ name: test.name, pass: result.pass });
    } catch (error) {
      console.log(`❌ EXCEPTION: ${error.message}`);
      results.push({ name: test.name, pass: false });
    }
  }

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));

  const passed = results.filter(r => r.pass).length;
  const total = results.length;

  for (const result of results) {
    const status = result.pass ? '✅ PASS' : '❌ FAIL';
    console.log(`${status}: ${result.name}`);
  }

  console.log(`\nTotal: ${passed}/${total} tests passed`);

  if (passed === total) {
    console.log('\n🎉 All tests passed!');
    return 0;
  } else {
    console.log(`\n⚠️  ${total - passed} test(s) failed`);
    return 1;
  }
}

// Run tests if this is the main module
if (typeof module !== 'undefined' && require.main === module) {
  runAllTests().then(exitCode => process.exit(exitCode));
} else if (typeof window !== 'undefined') {
  // Browser environment
  window.runVoiceGenerationTests = runAllTests;
  console.log('Voice generation tests loaded. Run: runVoiceGenerationTests()');
}
