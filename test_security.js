const fs = require('fs');
const assert = require('assert');

function testFrontend() {
  const code = fs.readFileSync('secure_frontend.js', 'utf8');
  assert(!/innerHTML/.test(code), 'frontend uses innerHTML - XSS risk');
  assert(/textContent/.test(code) || /createTextNode/.test(code), 'frontend does not use safe text insertion');
  console.log('Frontend XSS checks passed');
}

function testBackend() {
  const code = fs.readFileSync('secure_backend.js', 'utf8');
  assert(/\?/g.test(code), 'Backend SQL statements should use parameter placeholders');
  assert(/pool\.execute/.test(code) || /pool\.query\(/.test(code), 'Backend should use parameterized query execution');
  assert(!/sk_live_/.test(code), 'No hardcoded Live secret keys in backend');
  assert(/JWT_SECRET/.test(fs.readFileSync('.env.example', 'utf8')), 'JWT secret placeholder missing in .env.example');
  console.log('Backend SQL injection checks passed');
}

function testSecrets() {
  const input = fs.readFileSync('input.json', 'utf8');
  assert(!/sk_live_/.test(input), 'Hardcoded secret found in input.json - should be removed');
  console.log('Secrets check passed');
}

function runAll() {
  testFrontend();
  testBackend();
  testSecrets();
  console.log('All security tests passed');
}

if (require.main === module) runAll();
module.exports = { testFrontend, testBackend, testSecrets };
