const http = require('http');
const crypto = require('crypto');

function testRequest(method, path, headers = {}, body = null) {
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
    if (body) req.write(body);
    req.end();
  });
}

function signJwt(payload, secret) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const base64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret)
    .update(`${base64(header)}.${base64(payload)}`)
    .digest('base64url');
  return `${base64(header)}.${base64(payload)}.${sig}`;
}

async function run() {
  console.log('=== TEST: Auth login with wrong creds (should fail) ===');
  // First find the auth route
  const authTry = await testRequest('GET', '/api/trpc/auth.login?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22email%22%3A%22bad%40bad.com%22%2C%22password%22%3A%22wrong%22%7D%7D%7D');
  console.log('  Status:', authTry.status);
  console.log('  Body:', authTry.body ? authTry.body.substring(0, 400) : 'N/A');

  console.log('\n=== TEST: Forge valid JWT for admin auth ===');
  const token = signJwt({ userId: 999, username: 'fake', role: 'admin', type: 'admin' }, 'test_secret_for_audit');
  console.log('  Generated token (first 60 chars):', token.substring(0, 60) + '...');
  const adminAuth = await testRequest('GET', '/api/trpc/admin.dashboardStats?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%2C%22meta%22%3A%7B%22values%22%3A%5B%22undefined%22%5D%7D%7D%7D',
    { 'x-admin-token': token });
  console.log('  Status:', adminAuth.status);
  console.log('  Body (first 400):', adminAuth.body ? adminAuth.body.substring(0, 400) : 'N/A');

  console.log('\n=== TEST: Upload with forged JWT ===');
  const uploadAuth = await testRequest('POST', '/api/upload', { 'x-admin-token': token });
  console.log('  Status:', uploadAuth.status);
  console.log('  Body (first 200):', uploadAuth.body ? uploadAuth.body.substring(0, 200) : 'N/A');

  console.log('\n=== TEST: tRPC public.productList (no params) ===');
  const pl = await testRequest('GET', '/api/trpc/public.productList?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22fr%22%7D%7D%7D');
  console.log('  Status:', pl.status);
  console.log('  Body (first 400):', pl.body ? pl.body.substring(0, 400) : 'N/A');

  console.log('\n=== TEST: tRPC public.testimonialList ===');
  const tl = await testRequest('GET', '/api/trpc/public.testimonialList?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22fr%22%7D%7D%7D');
  console.log('  Status:', tl.status);
  console.log('  Body (first 400):', tl.body ? tl.body.substring(0, 400) : 'N/A');

  console.log('\n=== TEST: tRPC public.faqList ===');
  const fl = await testRequest('GET', '/api/trpc/public.faqList?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22fr%22%7D%7D%7D');
  console.log('  Status:', fl.status);
  console.log('  Body (first 400):', fl.body ? fl.body.substring(0, 400) : 'N/A');

  console.log('\n=== TEST: tRPC public.currencyGetDefault ===');
  const cl = await testRequest('GET', '/api/trpc/public.currencyGetDefault?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%2C%22meta%22%3A%7B%22values%22%3A%5B%22undefined%22%5D%7D%7D%7D');
  console.log('  Status:', cl.status);
  console.log('  Body (first 400):', cl.body ? cl.body.substring(0, 400) : 'N/A');

  console.log('\n=== TEST: tRPC public.newsletterSubscribe ===');
  const ns = await testRequest('GET', '/api/trpc/public.newsletterSubscribe?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22email%22%3A%22test%40test.com%22%2C%22languageCode%22%3A%22fr%22%7D%7D%7D');
  console.log('  Status:', ns.status);
  console.log('  Body (first 400):', ns.body ? ns.body.substring(0, 400) : 'N/A');

  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
