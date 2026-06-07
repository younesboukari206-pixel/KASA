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
  // Get the admin bundle
  const admin = await testRequest('GET', '/assets/AdminDashboard-7De42_ij.js', {});
  if (admin.body) {
    const trpcChecks = [
      'admin.productList',
      'admin.productCreate',
      'admin.productUpdate',
      'admin.productDelete',
      'admin.productGalleryList',
      'admin.productGalleryAdd',
      'admin.productGalleryDelete',
      'admin.currencyUpdate',
      'admin.currencyList',
      'admin.currencySetDefault',
      'admin.translationList',
      'admin.translationCreate',
      'admin.translationUpdate',
      'admin.customerList',
      'admin.orderList',
      'admin.testimonialList',
      'admin.testimonialCreate',
      'admin.faqList',
      'admin.faqCreate',
      'admin.categoryList',
      'admin.categoryCreate',
      'admin.dashboardStats',
      'admin.userList',
      'admin.userUpdatePassword',
    ];
    console.log('=== tRPC procedures in ADMIN bundle ===');
    for (const c of trpcChecks) {
      const found = admin.body.includes(c);
      console.log(`  ${found ? 'OK' : 'MISSING'} ${c}`);
    }
    console.log('\nAdmin bundle size:', admin.body.length, 'bytes');
  }

  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
