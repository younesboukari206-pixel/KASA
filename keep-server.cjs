const { spawn } = require('child_process');
const path = require('path');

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
  stdio: 'ignore',
});

console.log('Server PID:', child.pid);
// Keep parent alive
setInterval(() => {}, 60000);
