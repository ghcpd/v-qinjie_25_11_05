Summary of fixes, explanations, and instructions

**XSS (Reflected/Stored)**:
- Issue: Using `innerHTML` with user-controlled data allows script injection.
- Fix: Use `textContent` or create elements and set `textContent`. In React, avoid `dangerouslySetInnerHTML` or sanitize before use. Add CSP header.

**SQL Injection**:
- Issue: String interpolation into SQL builds queries attacker can manipulate.
- Fix: Use prepared statements / parameterized queries (e.g., `pool.execute(query, [params])`) and validate inputs. Use least-privilege DB user.

**IDOR**:
- Issue: Exposing resources by ID without verifying the requesting user's authorization.
- Fix: Enforce authorization checks (ownership or ACL) before returning resources. Use middleware to centralize checks.

**Hardcoded secrets**:
- Issue: Embedding keys in source risks exposure and secret sprawl.
- Fix: Move to environment variables or secret manager. Add `.env.example` and ensure `.env` is gitignored.

**Insecure endpoints and headers**:
- Issue: Missing security headers and allowing HTTP on production.
- Fix: Use `helmet`, CSP, HSTS, rate-limiting, and enforce HTTPS (via LB or Express with `trust proxy`).

Run the automated audit locally:

```powershell
# Ensure Node.js installed
node -v
# Run audit
bash run_security_audit.sh
``` 
