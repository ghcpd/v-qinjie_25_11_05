Usage:

1. Install dependencies: npm install
2. Run security test only: npm run security:test
3. Run full audit shell script: bash run_security_audit.sh (or run_security_audit.ps1 on Windows)

Files created:
- src/frontend/safeRenderer.js: XSS-safe rendering example
- src/backend/userRoute.js: SQLi-safe route using parameterized queries
- src/backend/profileRoute.js: IDOR-safe route with authorization checks
- src/config/keys.js: Secrets moved to environment variables
- security/report.json: JSON-formatted vulnerability report
- tests/test_security.js: Automated static checks

Notes: In production, add more runtime tests using integration tests and dynamic scanners.
