const fs = require('fs');
const path = require('path');

const report = { results: [], passed: true };

function checkFile(filePath, testName, predicate, message) {
  const fullPath = path.resolve(filePath);
  const content = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf-8') : null;
  const passed = content && predicate(content);
  report.results.push({ testName, file: filePath, passed, message: passed ? 'OK' : message || 'FAILED' });
  if (!passed) report.passed = false;
}

// 1) XSS: ensure no innerHTML usage and that textContent used
checkFile(
  './src/frontend/safeRenderer.js',
  'No innerHTML - use textContent',
  (c) => !/\.innerHTML\s*=/.test(c) && /textContent/.test(c),
  'innerHTML present or textContent not used'
);

// 2) SQLi: ensure parameterized queries ("?" or "$1") used and no string template
checkFile(
  './src/backend/userRoute.js',
  'Parameterized queries used in SQL route',
  (c) => /\?/.test(c) && !/`SELECT .*\${/.test(c),
  'Query appears to use string interpolation or lacks placeholders'
);

// 3) Hardcoded secret check: ensure no sk_live_ in repo and top-level API_KEY not assigned in code
// 4) IDOR: ensure profileRoute has authorization check for user id

// Search codebase for sk_live_
const repoFiles = fs.readdirSync(process.cwd(), { withFileTypes: true });
function containsPattern(dir, regex) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.git', 'coverage'].includes(e.name)) continue;
      if (containsPattern(p, regex)) return true;
    } else {
      const content = fs.readFileSync(p, 'utf-8');
      if (regex.test(content)) return true;
    }
  }
  return false;
}

const secretFound = containsPattern(process.cwd(), /sk_live_[0-9A-Za-z_\-]{10,}/);
report.results.push({ testName: 'No hardcoded API keys (sk_live_)', passed: !secretFound, file: 'repo', message: secretFound ? 'Hardcoded secret found' : 'OK' });
if (secretFound) report.passed = false;

// 4) Config: ensure config loads API_KEY from env
checkFile(
  './src/config/keys.js',
  'API key loaded from environment',
  (c) => /process\.env\.API_KEY/.test(c) || /process\.env\[["']API_KEY["']\]/.test(c),
  'API key not loaded from environment'
);

// IDOR static check - look for a simple req.user check in profile route
checkFile(
  './src/backend/profileRoute.js',
  'IDOR protection: authorization check present for profile access',
  (c) => /req\.user/.test(c) && /(req\.user\.id|req.user &&)/.test(c),
  'No authorization check present'
);

// Output results to console and to security/test_results.json
const out = path.resolve('./security/test_results.json');
fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

if (!report.passed) {
  process.exitCode = 2; // indicate failure
}
