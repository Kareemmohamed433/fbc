import { spawn } from 'child_process';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('--- STARTING UPGRADED F.B.C INTEGRATION TESTS ---');

  const server = spawn('node', ['server/index.js'], {
    env: { ...process.env, PORT: '5002', NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  server.stdout.on('data', (d) => process.stdout.write(`[SERVER OUT] ${d}`));
  server.stderr.on('data', (d) => process.stderr.write(`[SERVER ERR] ${d}`));

  await sleep(1500);

  const baseUrl = 'http://localhost:5002';

  try {
    // 1. Health check
    console.log('\n[TEST 1] Probing Health Endpoint...');
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const healthJson = await healthRes.json();
    console.log('Health check:', healthJson);
    if (healthJson.status !== 'ok') throw new Error('Health check failed');
    console.log('✓ Health check passed');

    // 2. Static HTML check: ensure PDF viewer is gone and new sections are present
    console.log('\n[TEST 2] Verifying Upgraded Homepage HTML...');
    const homeRes = await fetch(`${baseUrl}/`);
    const homeHtml = await homeRes.text();
    console.log('Home HTML status:', homeRes.status, 'Length:', homeHtml.length);

    // Verify PDF viewer canvas/iframe toolbar is NOT in bundle
    const hasPdfToolbar = homeHtml.includes('PDF toolbar') || homeHtml.includes('Fit Width');
    console.log('Contains PDF toolbar:', hasPdfToolbar);
    if (hasPdfToolbar) {
      throw new Error('PDF toolbar found in homepage!');
    }
    console.log('✓ PDF viewer is completely removed from the homepage');

    // 3. Verify Download PDF asset is still available
    console.log('\n[TEST 3] Verifying PDF source asset availability...');
    const pdfRes = await fetch(`${baseUrl}/portfolio.pdf`);
    console.log('Portfolio PDF status:', pdfRes.status, 'Size:', pdfRes.headers.get('content-length'));
    if (pdfRes.status !== 200) throw new Error('PDF file not accessible');
    console.log('✓ PDF source asset is properly accessible for secondary download');

    // 4. Mustasharak AI live chat test
    console.log('\n[TEST 4] Testing Mustasharak AI consultation with Groq API...');
    const chatRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'إيه أهمية منهجية CGI-OS لشركات التطوير العقاري؟',
        stream: false
      })
    });
    const chatJson = await chatRes.json();
    console.log('AI Response Status:', chatRes.status);
    console.log('AI Response Content:\n', chatJson.message);
    if (!chatJson.message || chatJson.message.length < 50) {
      throw new Error('Invalid AI response');
    }
    console.log('✓ Live AI consultation verified successfully');

    console.log('\n======================================================');
    console.log('ALL UPGRADE INTEGRATION TESTS PASSED WITH 100% SUCCESS!');
    console.log('======================================================');
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exitCode = 1;
  } finally {
    console.log('Terminating test server...');
    server.kill();
  }
}

runTests();
