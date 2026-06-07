const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

const env = {
  ...process.env,
  NODE_ENV: 'production',
  JWT_SECRET: 'test_secret_for_audit',
  DATABASE_URL: 'mysql://dummy:dummy@localhost:3306/dummy',
  PORT: '3777',
  APP_ID: 'test',
  APP_SECRET: 'test',
  KIMI_AUTH_URL: 'http://localhost:8080',
  KIMI_OPEN_URL: 'http://localhost:8080',
};

const child = spawn('node', ['dist/boot.js'], {
  cwd: path.resolve('C:/Users/METRO/Desktop/app'),
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
});

child.stdout.on('data', (d) => process.stdout.write(`[SERVER] ${d}`));
child.stderr.on('data', (d) => process.stderr.write(`[SERVER-ERR] ${d}`));
child.on('exit', (code) => console.log(`[SERVER] exited with code ${code}`));

function testRequest(method, path, headers = {}) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3777,
      path,
      method,
      headers: { ...headers },
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.setTimeout(5000, () => { req.destroy(); resolve({ error: 'TIMEOUT' }); });
    req.end();
  });
}

async function runTests() {
  console.log('\n=== TEST A: /admin with text/html accept ===');
  const a = await testRequest('GET', '/admin', { Accept: 'text/html' });
  console.log('Status:', a.status);
  console.log('Content-Type:', a.headers && a.headers['content-type']);
  if (a.body) {
    console.log('Has <html>:', a.body.includes('<html'));
    console.log('Has script tag:', a.body.includes('<script'));
    console.log('First 200:', a.body.substring(0, 200));
  }

  console.log('\n=== TEST B: /login with text/html accept ===');
  const b = await testRequest('GET', '/login', { Accept: 'text/html' });
  console.log('Status:', b.status);
  console.log('Content-Type:', b.headers && b.headers['content-type']);

  console.log('\n=== TEST C: /nonexistent with text/html accept ===');
  const c = await testRequest('GET', '/this-does-not-exist', { Accept: 'text/html' });
  console.log('Status:', c.status);
  console.log('Content-Type:', c.headers && c.headers['content-type']);

  console.log('\n=== TEST D: Static JS bundle ===');
  const d = await testRequest('GET', '/assets/index-LTZMq4Wv.js', {});
  console.log('Status:', d.status);
  console.log('Content-Type:', d.headers && d.headers['content-type']);
  console.log('Size:', d.body ? d.body.length : 'N/A');

  console.log('\n=== TEST E: tRPC ping ===');
  const e = await testRequest('GET', '/api/trpc/ping?batch=1&input=%7B%220%22%3A%7B%7D%7D');
  console.log('Status:', e.status);
  console.log('Body (first 200):', e.body ? e.body.substring(0, 200) : 'N/A');

  console.log('\n=== TEST F: tRPC public.translationGet (no DB -> error expected) ===');
  const f = await testRequest('GET', '/api/trpc/public.translationGet?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22en%22%7D%7D%7D');
  console.log('Status:', f.status);
  console.log('Body (first 400):', f.body ? f.body.substring(0, 400) : 'N/A');

  console.log('\n=== TEST G: Upload route with auth header ===');
  const g = await testRequest('POST', '/api/upload', { 'x-admin-token': 'fake-token' });
  console.log('Status:', g.status);
  console.log('Body:', g.body);

  console.log('\n=== TEST H: OAuth callback route ===');
  const h = await testRequest('GET', '/api/oauth/callback');
  console.log('Status:', h.status);
  console.log('Body (first 200):', h.body ? h.body.substring(0, 200) : 'N/A');

  console.log('\n=== TEST I: Static CSS ===');
  const i = await testRequest('GET', '/assets/index-DJV8u4QO.css', {});
  console.log('Status:', i.status);
  console.log('Size:', i.body ? i.body.length : 'N/A');

  child.kill();
  process.exit(0);
}

setTimeout(runTests, 3000);
