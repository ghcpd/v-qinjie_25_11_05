#!/usr/bin/env bash
echo "Running security audit..."
node test_security.js
rc=$?
if [ $rc -eq 0 ]; then
  echo "No high-risk patterns found."
else
  echo "Potential issues detected. See security_audit_output.json"
fi
exit $rc
