Explanations of fixes:

1) Cross-Site Scripting (XSS)
- Vulnerability: user input was inserted into innerHTML, allowing arbitrary script execution when the input contains HTML/JS.
- Fix: Use URLSearchParams to parse parameters and insert with textContent or DOM createTextNode. In React rely on JSX which auto-escapes content.

2) SQL Injection
- Vulnerability: Dynamic concatenation of user input into SQL strings allowed attackers to inject SQL.
- Fix: Use prepared statements/parameterized queries (mysql2 pool.execute with ? placeholders) which separate data from code.

3) IDOR
- Vulnerability: Endpoints returning data based on user-supplied ids without authorization checks allow users to access others' data.
- Fix: Use authentication (JWT) and server-side check that the requested resource belongs to the authenticated user.

4) Hardcoded Secrets
- Vulnerability: Secrets checked into repository (API keys) allow attackers to misuse access.
- Fix: Remove secrets from code; load from environment variables and use a secrets manager. Provide .env.example as guidance.

5) HTTP Security Headers and TLS
- Fix: Use Helmet to set secure headers; enforce HTTPS and HSTS in production.

Tests provided in test_security.js validate code patterns and the absence of hardcoded secrets.
