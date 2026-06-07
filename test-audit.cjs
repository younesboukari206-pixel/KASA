const http = require('http');

function testRequest(method, path, body = null, headers = {}) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 3777,
      path,
      method,
      headers: { ...headers },
    };
    const req = http.request(options, (res) => {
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

async function run() {
  console.log('=== TEST 1: Homepage ===');
  const home = await testRequest('GET', '/');
  console.log('Status:', home.status);
  console.log('Content-Type:', home.headers && home.headers['content-type']);
  console.log('Size:', home.body ? home.body.length : 'N/A');
  if (home.body) {
    console.log('Has <html>:', home.body.includes('<html'));
    console.log('Has KASA:', home.body.toLowerCase().includes('kasa'));
    console.log('Has script:', home.body.includes('<script'));
    console.log('First 500 chars:', home.body.substring(0, 500));
  }

  console.log('\n=== TEST 2: Admin route ===');
  const admin = await testRequest('GET', '/admin');
  console.log('Status:', admin.status);
  console.log('Content-Type:', admin.headers && admin.headers['content-type']);
  if (admin.body) {
    console.log('Has KASA Admin:', admin.body.includes('KASA'));
  }

  console.log('\n=== TEST 3: Login route ===');
  const login = await testRequest('GET', '/login');
  console.log('Status:', login.status);

  console.log('\n=== TEST 4: 404 route ===');
  const notFound = await testRequest('GET', '/some-nonexistent-route');
  console.log('Status:', notFound.status);

  console.log('\n=== TEST 5: Upload without auth (should 401) ===');
  const upload = await testRequest('POST', '/api/upload', 'data');
  console.log('Status:', upload.status);
  console.log('Body:', upload.body);

  console.log('\n=== TEST 6: Static asset ===');
  const static_ = await testRequest('GET', '/uploads/products/');
  console.log('Status:', static_.status);

  console.log('\n=== TEST 7: tRPC endpoint ===');
  const trpc = await testRequest('GET', '/api/trpc/public.ping?batch=1&input=%7B%220%22%3A%7B%7D%7D');
  console.log('Status:', trpc.status);
  console.log('Body (first 200):', trpc.body ? trpc.body.substring(0, 200) : 'N/A');

  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
