# Vulnerability Explanations and Fixes

## Cross-Site Scripting (XSS)
- Explanation: The original frontend code pulled a value from `window.location.search` and inserted it into the DOM using `innerHTML`, which allows attackers to craft a URL that injects JavaScript into page context.
- Fix: Avoid using `innerHTML`; use `textContent` to insert text without interpreting HTML. If HTML is necessary, sanitize input using a library like DOMPurify.
- Example (Insecure):

```js
const userInput = window.location.search.split('=')[1];
document.body.innerHTML = `<h2>Welcome ${userInput}</h2>`;
```

- Example (Secure):

```js
const params = new URLSearchParams(window.location.search);
const userInput = params.get('name') || 'Guest';
const h2 = document.createElement('h2');
h2.textContent = `Welcome ${escapeHTML(userInput)}`;
document.body.appendChild(h2);
```

## SQL Injection
- Explanation: The backend built SQL using string interpolation with untrusted input. This allows an attacker to inject SQL commands.
- Fix: Use parameterized queries (prepared statements), input validation, and least-privilege DB account.
- Example (Insecure):

```js
const query = `SELECT * FROM users WHERE name = '${req.query.name}'`;
db.query(query, (err, result) => res.send(result));
```

- Example (Secure):

```js
const [rows] = await pool.execute('SELECT id, name, email FROM users WHERE name = ?', [value.name || '']);
res.json(rows);
```

## Hardcoded Secrets
- Explanation: Secrets, tokens, and API keys hardcoded in source control can be leaked and abused.
- Fix: Move secrets into environment variables or a dedicated secrets manager. Use `.env` only for local development and never commit real keys.

- Example (Insecure):
```js
const API_KEY = 'sk_live_51JZfEXAMPLESECRET';
```

- Example (Secure):
```js
const API_KEY = process.env.API_KEY; // Set via environment variable or secret manager
```

## Insecure HTTP / Missing Security Headers
- Recommendation: Always serve traffic over HTTPS, use Helmet for secure headers (CSP, HSTS), and ensure cookies are secure. Add rate limiting and CORS policies appropriately.

## Insecure Direct Object References (IDOR)
- Explanation: When a route returns data based solely on an ID in the path without verifying access control, attackers can retrieve other users' data.
- Fix: Verify the authenticated user's identity and role before returning resource data.

- Example mitigation:
```js
if (req.user.id !== requestedId && req.user.role !== 'admin') {
  return res.status(403).json({ message: 'Forbidden' });
}
```

## Testing and Validation
- The `test_security.js` file performs static checks and basic functional tests for XSS escaping, parameterized queries, IDOR checks, and secret exposure.
- `run_security_audit.sh` runs the tests and a few static grep scans, then emits a `security_report.json` summarizing mitigations.
