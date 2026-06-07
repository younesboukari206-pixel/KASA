const http = require('http');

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

async function run() {
  const results = {};

  console.log('=== TEST A: /admin (HTML accept) ===');
  const a = await testRequest('GET', '/admin', { Accept: 'text/html' });
  results.admin = a;
  console.log('  Status:', a.status);
  console.log('  Content-Type:', a.headers && a.headers['content-type']);
  if (a.body) console.log('  Has <html>:', a.body.includes('<html'), 'Has script:', a.body.includes('<script'));

  console.log('\n=== TEST B: /login (HTML accept) ===');
  const b = await testRequest('GET', '/login', { Accept: 'text/html' });
  results.login = b;
  console.log('  Status:', b.status);
  console.log('  Content-Type:', b.headers && b.headers['content-type']);
  if (b.body) console.log('  Has <html>:', b.body.includes('<html'));

  console.log('\n=== TEST C: /nonexistent (HTML accept) ===');
  const c = await testRequest('GET', '/this-does-not-exist', { Accept: 'text/html' });
  results.notfound = c;
  console.log('  Status:', c.status);
  console.log('  Content-Type:', c.headers && c.headers['content-type']);

  console.log('\n=== TEST D: Static JS bundle ===');
  const d = await testRequest('GET', '/assets/index-LTZMq4Wv.js', {});
  results.js = d;
  console.log('  Status:', d.status);
  console.log('  Content-Type:', d.headers && d.headers['content-type']);
  console.log('  Size:', d.body ? d.body.length : 'N/A');

  console.log('\n=== TEST E: tRPC ping ===');
  const e = await testRequest('GET', '/api/trpc/ping?batch=1&input=%7B%220%22%3A%7B%7D%7D');
  results.ping = e;
  console.log('  Status:', e.status);
  console.log('  Body:', e.body ? e.body.substring(0, 300) : 'N/A');

  console.log('\n=== TEST F: tRPC public.translationGet ===');
  const f = await testRequest('GET', '/api/trpc/public.translationGet?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22en%22%7D%7D%7D');
  results.translation = f;
  console.log('  Status:', f.status);
  console.log('  Body:', f.body ? f.body.substring(0, 500) : 'N/A');

  console.log('\n=== TEST G: Upload without auth ===');
  const g = await testRequest('POST', '/api/upload', { 'x-admin-token': 'fake-token' });
  results.upload = g;
  console.log('  Status:', g.status);
  console.log('  Body:', g.body);

  console.log('\n=== TEST H: Static CSS ===');
  const h = await testRequest('GET', '/assets/index-DJV8u4QO.css', {});
  results.css = h;
  console.log('  Status:', h.status);
  console.log('  Size:', h.body ? h.body.length : 'N/A');

  console.log('\n=== TEST I: Admin API no auth ===');
  const i = await testRequest('GET', '/api/trpc/admin.productList?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%2C%22meta%22%3A%7B%22values%22%3A%5B%22undefined%22%5D%7D%7D%7D');
  results.adminApi = i;
  console.log('  Status:', i.status);
  console.log('  Body:', i.body ? i.body.substring(0, 300) : 'N/A');

  console.log('\n=== SUMMARY ===');
  console.log(JSON.stringify({
    admin_html: results.admin && results.admin.status,
    login_html: results.login && results.login.status,
    notfound_html: results.notfound && results.notfound.status,
    static_js: results.js && results.js.status,
    static_css: results.css && results.css.status,
    trpc_ping: results.ping && results.ping.status,
    trpc_translation: results.translation && results.translation.status,
    trpc_admin_noauth: results.adminApi && results.adminApi.status,
    upload_noauth: results.upload && results.upload.status,
  }, null, 2));

  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
