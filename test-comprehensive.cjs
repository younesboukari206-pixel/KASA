const http = require('http');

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

async function run() {
  console.log('=== TEST: adminAuth.login (admin login) ===');
  const login = await testRequest('POST', '/api/trpc/adminAuth.login?batch=1',
    { 'Content-Type': 'application/json' },
    JSON.stringify({ "0": { "json": { "username": "kasa_admin", "password": "KASA2026Secure!" } } })
  );
  console.log('  Status:', login.status);
  console.log('  Body (first 500):', login.body ? login.body.substring(0, 500) : 'N/A');

  console.log('\n=== TEST: adminAuth.login with bad creds ===');
  const bad = await testRequest('POST', '/api/trpc/adminAuth.login?batch=1',
    { 'Content-Type': 'application/json' },
    JSON.stringify({ "0": { "json": { "username": "kasa_admin", "password": "wrong_password_123" } } })
  );
  console.log('  Status:', bad.status);
  console.log('  Body (first 500):', bad.body ? bad.body.substring(0, 500) : 'N/A');

  console.log('\n=== TEST: adminAuth.login with too-short password (validation) ===');
  const short_ = await testRequest('POST', '/api/trpc/adminAuth.login?batch=1',
    { 'Content-Type': 'application/json' },
    JSON.stringify({ "0": { "json": { "username": "kasa_admin", "password": "123" } } })
  );
  console.log('  Status:', short_.status);
  console.log('  Body (first 500):', short_.body ? short_.body.substring(0, 500) : 'N/A');

  console.log('\n=== TEST: orderCreate (public) ===');
  const order = await testRequest('POST', '/api/trpc/public.orderCreate?batch=1',
    { 'Content-Type': 'application/json' },
    JSON.stringify({ "0": { "json": { "fullName": "Test User", "phone": "+213123456789", "productName": "KASA Test", "quantity": 1, "country": "Algeria", "city": "Algiers", "address": "123 Test St" } } })
  );
  console.log('  Status:', order.status);
  console.log('  Body (first 500):', order.body ? order.body.substring(0, 500) : 'N/A');

  console.log('\n=== TEST: auth.me (no cookie) ===');
  const me = await testRequest('GET', '/api/trpc/auth.me?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%2C%22meta%22%3A%7B%22values%22%3A%5B%22undefined%22%5D%7D%7D%7D');
  console.log('  Status:', me.status);
  console.log('  Body (first 500):', me.body ? me.body.substring(0, 500) : 'N/A');

  console.log('\n=== TEST: public.contactCreate ===');
  const contact = await testRequest('POST', '/api/trpc/public.contactCreate?batch=1',
    { 'Content-Type': 'application/json' },
    JSON.stringify({ "0": { "json": { "name": "Test", "email": "test@test.com", "subject": "Test", "message": "Hello" } } })
  );
  console.log('  Status:', contact.status);
  console.log('  Body (first 500):', contact.body ? contact.body.substring(0, 500) : 'N/A');

  console.log('\n=== TEST: 404 unknown procedure ===');
  const notfound = await testRequest('GET', '/api/trpc/nonexistent.procedure?batch=1&input=%7B%220%22%3A%7B%7D%7D');
  console.log('  Status:', notfound.status);
  console.log('  Body (first 200):', notfound.body ? notfound.body.substring(0, 200) : 'N/A');

  console.log('\n=== TEST: HEAD on homepage ===');
  const head = await testRequest('HEAD', '/');
  console.log('  Status:', head.status);

  console.log('\n=== TEST: homepage bundle (verify kasa-blue in CSS) ===');
  const css = await testRequest('GET', '/assets/index-DJV8u4QO.css', {});
  if (css.body) {
    console.log('  Has kasa-blue:', css.body.includes('kasa-blue'));
    console.log('  Has kasa-red:', css.body.includes('kasa-red'));
    console.log('  Has kasa-pink:', css.body.includes('kasa-pink'));
  }

  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
