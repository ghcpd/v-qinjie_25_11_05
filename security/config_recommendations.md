Best-practice configuration recommendations:

1) Use Helmet in Express to set secure headers:
   const helmet = require('helmet');
   app.use(helmet());
   // Configure additional helmet policies

2) Enforce HTTPS, HSTS and redirect HTTP to HTTPS. Set secure cookies (SameSite, Secure, HttpOnly):
   app.use((req, res, next) => {
     if (req.headers['x-forwarded-proto'] !== 'https') {
       return res.redirect(301, `https://${req.headers.host}${req.url}`);
     }
     next();
   });

3) Content Security Policy (CSP): restrict sources for scripts, styles, and images. Example with Helmet:
   app.use(helmet.contentSecurityPolicy({
     directives: {
       defaultSrc: ["'self'"],
       scriptSrc: ["'self'", "https://trusted-cdn.example.com"],
       objectSrc: ["'none'"],
       upgradeInsecureRequests: [],
     },
   }));

4) Secrets: use environment variables, key management (Vault, AWS Secrets Manager), and never commit .env files. Add .env to .gitignore.

5) Input validation and escape outputs: use input validation libraries and avoid direct insertion of untrusted input into HTML or SQL. Use parameterized queries.

6) Use secure cookies, CSRF protection (csurf), length checks and rate limiting (express-rate-limit), and logging/monitoring.

7) Use TLS/HTTPS with a modern cipher suite and certificates from a trusted CA. Enable OCSP stapling and keep dependencies up-to-date.

8) CORS: configure allowed origins carefully.

9) Run static analysis tools and security scanners (npm audit, Snyk, GitHub Advanced Security) in CI.
