// test-openvoice.js - Test OpenVoice server integration
const fetch = require('node-fetch');

const OPENVOICE_URL = process.env.OPENVOICE_URL || 'http://localhost:7000';

async function testHealth() {
  console.log('\n--- Testing OpenVoice Health ---');
  try {
    const res = await fetch(`${OPENVOICE_URL}/health`);
    const data = await res.json();
    console.log('✅ Health check passed:', data);
    return true;
  } catch (error) {
    console.error('❌ Health check failed:', error.message);
    return false;
  }
}

async function testSupportedLanguages() {
  console.log('\n--- Testing Supported Languages ---');
  try {
    const res = await fetch(`${OPENVOICE_URL}/supported-languages`);
    const data = await res.json();
    console.log('✅ Supported languages:', data.languages);
    return true;
  } catch (error) {
    console.error('❌ Failed to get languages:', error.message);
    return false;
  }
}

async function testStoredVoices() {
  console.log('\n--- Testing Stored Voices ---');
  try {
    const res = await fetch(`${OPENVOICE_URL}/stored-voices`);
    const data = await res.json();
    console.log('✅ Stored voices:', data.voices);
    return true;
  } catch (error) {
    console.error('❌ Failed to get stored voices:', error.message);
    return false;
  }
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('OPENVOICE SERVER INTEGRATION TESTS');
  console.log('='.repeat(60));
  console.log(`Testing against: ${OPENVOICE_URL}`);
  console.log('='.repeat(60));

  const results = {};
  
  results['Health Check'] = await testHealth();
  results['Supported Languages'] = await testSupportedLanguages();
  results['Stored Voices'] = await testStoredVoices();

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));

  let passCount = 0;
  let failCount = 0;

  for (const [name, passed] of Object.entries(results)) {
    const status = passed ? '✓ PASS' : '✗ FAIL';
    console.log(`${status}: ${name}`);
    if (passed) passCount++;
    else failCount++;
  }

  console.log('='.repeat(60));
  console.log(`Total: ${passCount} passed, ${failCount} failed`);
  console.log('='.repeat(60));

  process.exit(failCount > 0 ? 1 : 0);
}

runTests().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
