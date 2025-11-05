Recommendations for Express security headers and HTTPS

- Use `helmet` to set safe default headers:
  - `npm install helmet`
  - Example: `app.use(require('helmet')());`
- Configure Content Security Policy (CSP) tailored to your app to mitigate XSS.
- Enforce HSTS: `app.use(helmet.hsts({ maxAge: 31536000, includeSubDomains: true }));`
- Always redirect HTTP to HTTPS at the load balancer or in Express (only in non-dev environments).
- Add rate limiting (e.g., `express-rate-limit`) to sensitive endpoints.
- Ensure `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy` are set (helmet does this).

Example minimal server snippet:

```js
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const app = express();

app.use(helmet());
app.use(rateLimit({ windowMs: 15*60*1000, max: 100 }));

// CSP example - customize for your allowed sources
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "https://trusted.cdn.example"],
    objectSrc: ["'none'"],
    upgradeInsecureRequests: []
  }
}));

// Redirect HTTP to HTTPS (behind a proxy/load balancer set `trust proxy`)
app.enable('trust proxy');
app.use((req, res, next) => {
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') return next();
  res.redirect(301, 'https://' + req.headers.host + req.originalUrl);
});

module.exports = app;
```
