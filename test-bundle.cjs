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
  console.log('=== Check JS bundle for section components ===');
  const js = await testRequest('GET', '/assets/index-LTZMq4Wv.js', {});
  if (js.body) {
    const checks = [
      'HeroSection',
      'AboutSection',
      'ProductsSection',
      'TestimonialsSection',
      'FAQSection',
      'ContactSection',
      'WhyChooseSection',
      'NewsletterSection',
      'whatsapp',
      'scrollTo',
      'kasa-blue',
      'kasa-red',
    ];
    for (const c of checks) {
      const found = js.body.includes(c) || js.body.toLowerCase().includes(c.toLowerCase());
      console.log(`  ${found ? 'OK' : 'MISSING'} ${c}`);
    }
    // Look for tRPC procedures
    const trpcChecks = [
      'adminAuth.login',
      'admin.productList',
      'admin.productCreate',
      'public.productList',
      'public.testimonialList',
      'public.faqList',
      'public.translationGet',
      'public.currencyGetDefault',
      'public.orderCreate',
      'public.newsletterSubscribe',
      'admin.productGalleryList',
      'admin.productGalleryAdd',
      'admin.currencyUpdate',
      'admin.translationList',
    ];
    console.log('\n=== tRPC procedures in client bundle ===');
    for (const c of trpcChecks) {
      const found = js.body.includes(c);
      console.log(`  ${found ? 'OK' : 'MISSING'} ${c}`);
    }
  }

  console.log('\n=== Mobile User-Agent test ===');
  const mobile = await testRequest('GET', '/', {
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1',
    Accept: 'text/html'
  });
  console.log('  Status:', mobile.status);
  console.log('  Has viewport meta:', mobile.body.includes('viewport'));

  console.log('\n=== Cookie test (kasa_language) ===');
  // Just verify the I18n endpoint works
  const lang = await testRequest('GET', '/api/trpc/public.translationGet?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22fr%22%7D%7D%7D');
  console.log('  Status (fr):', lang.status);
  const lang2 = await testRequest('GET', '/api/trpc/public.translationGet?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22ar%22%7D%7D%7D');
  console.log('  Status (ar):', lang2.status);
  const lang3 = await testRequest('GET', '/api/trpc/public.translationGet?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22languageCode%22%3A%22en%22%7D%7D%7D');
  console.log('  Status (en):', lang3.status);

  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
