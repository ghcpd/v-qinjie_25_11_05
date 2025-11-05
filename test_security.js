// test_security.js
// Simple Node.js tests to verify basic security mitigations

const fs = require('fs');
const path = require('path');
const assert = require('assert');

function testEscapeHTML() {
  const { execSync } = require('child_process');
  const code = fs.readFileSync(path.join(__dirname, 'secure_frontend.js'), 'utf8');
  assert(code.includes('escapeHTML'), 'escapeHTML function missing');

  // Evaluate a simple escape function by extracting it via RegExp (quick test)
  const escapeMatch = code.match(/function escapeHTML\([^)]*\) \{[\s\S]*?\n\}/);
  assert(escapeMatch, 'escapeHTML function not found');

  const escapeFn = new Function(escapeMatch[0] + '; return escapeHTML;')();
  const input = '<script>alert("x")</script>';
  const escaped = escapeFn(input);
  assert(!escaped.includes('<script>'), 'XSS not mitigated; script tag still present');
}

function testParameterizedQueries() {
  const backend = fs.readFileSync(path.join(__dirname, 'secure_backend.js'), 'utf8');
  // Ensure parameter placeholder is used to avoid string interpolation
  assert(backend.includes("'SELECT id, name, email FROM users WHERE name = ?'") || backend.includes('WHERE name = ?'), 'Parameterized query not found - SQL injection risk');
  assert(backend.includes('pool.execute'), 'pool.execute not used for parameterized queries');
}

function testNoHardcodedSecrets() {
  // Scan repo for obvious hardcoded API key patterns (skip directories and unreadable files)
  const repoEntries = fs.readdirSync(__dirname, { withFileTypes: true });
  const pattern = /sk_live_[A-Za-z0-9_-]{8,}/; // basic pattern used in example
  let found = false;

  for (const dirent of repoEntries) {
    if (!dirent.isFile()) continue; // skip directories
    const file = dirent.name;
    try {
      const content = fs.readFileSync(path.join(__dirname, file), 'utf8');
      if (pattern.test(content)) {
        console.error(`Found hardcoded key pattern in ${file}`);
        found = true;
      }
      // Also find direct assignments like const API_KEY = '...'
      if (/const\s+API_KEY\s*=/.test(content)) {
        console.error(`Found hardcoded API_KEY assignment in ${file}`);
        found = true;
      }
    } catch (err) {
      // Ignore unreadable files (binary, permission issues), not an indicator of a secret leak
      continue;
    }
  }
  assert(!found, 'Hardcoded secrets detected');
}

function testIDORMitigation() {
  const backend = fs.readFileSync(path.join(__dirname, 'secure_backend.js'), 'utf8');
  assert(backend.includes('req.user') && backend.includes('req.user.id'), 'IDOR mitigation missing (req.user checks not present)');
}

function runTests() {
  try {
    testEscapeHTML();
    console.log('✅ XSS mitigation test passed');

    testParameterizedQueries();
    console.log('✅ SQL injection mitigation test passed');

    testNoHardcodedSecrets();
    console.log('✅ No hardcoded secrets');

    testIDORMitigation();
    console.log('✅ IDOR mitigation test passed');

    console.log('\nAll security tests passed.');
  } catch (err) {
    console.error('\nSecurity tests failed:', err.message);
    process.exit(1);
  }
}

if (require.main === module) runTests();

module.exports = { testEscapeHTML, testParameterizedQueries, testNoHardcodedSecrets, testIDORMitigation };
