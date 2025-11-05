#!/usr/bin/env bash
set -e
echo "Running security audit..."
# 1. Check for hardcoded secrets
if grep -R --line-number "sk_live_\|sk_test_\|SECRET_KEY\|PASSWORD" .; then
  echo "Potential hardcoded secret found"
fi
# 2. Run unit tests
node test_security.js
# 3. Output report
cat security_report.json

echo "Security audit completed"
