#!/usr/bin/env bash
set -euo pipefail

echo "Running security tests..."
node ./tests/test_security.js
rc=$?
if [ $rc -ne 0 ]; then
  echo "One or more security tests failed. See security/test_results.json for details."
  exit $rc
fi

echo "Security tests passed. Summary written to security/test_results.json"
