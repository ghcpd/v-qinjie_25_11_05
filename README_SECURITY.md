# Security Audit README

Run the automated security tests and checks:

- Unix / Git Bash / WSL:
  - Make the script executable: `chmod +x run_security_audit.sh`
  - Run: `./run_security_audit.sh`

- Windows PowerShell:
  - Run: `.










- Add pre-commit hooks to block commits of secrets.- Ensure `.env` contains example values and no real secrets are committed.- Add SAST/DAST tools in CI: OWASP ZAP, Snyk, GitGuardian, SonarQube.Recommended follow-ups:- `run_security_audit.sh` / `run_security_audit.ps1`: Execute `test_security.js`, run simple static scans for embedded keys and API key patterns, and write/confirm `security_report.json`.- `test_security.js`: Runs basic Node.js tests to assert mitigations for XSS, SQL injection, IDOR checks, and secret exposure.What the scripts do:un_security_audit.ps1`