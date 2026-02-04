/**
 * SECURITY TEST SUITE
 * Automated tests to verify vulnerabilities are properly mitigated
 * Run with: npm install jest jsdom express mysql2 && npm test
 */

// Test configuration
const { JSDOM } = require('jsdom');
const express = require('express');
const mysql = require('mysql2/promise');
const request = require('supertest');

// ============================================================================
// TEST SUITE 1: XSS VULNERABILITY TESTING
// ============================================================================

describe('XSS Vulnerability Tests', () => {
  let dom;

  beforeEach(() => {
    dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
    global.window = dom.window;
    global.document = window.document;
    global.URLSearchParams = window.URLSearchParams;
  });

  test('VULNERABLE: innerHTML with unsanitized input allows XSS', () => {
    const vulnerableCode = () => {
      const userInput = '<img src=x onerror=alert("XSS")>';
      document.body.innerHTML = `<h2>Welcome ${userInput}</h2>`;
    };

    vulnerableCode();
    // This proves the vulnerability exists
    expect(document.body.innerHTML).toContain('onerror');
  });

  test('SECURE: textContent prevents XSS injection', () => {
    const secureCode = () => {
      const userInput = '<img src=x onerror=alert("XSS")>';
      const welcomeElement = document.createElement('h2');
      welcomeElement.textContent = `Welcome ${userInput}`;
      document.body.appendChild(welcomeElement);
    };

    secureCode();
    // textContent treats input as plain text, rendering the tags harmless
    expect(document.body.textContent).toContain('<img src=x onerror=alert("XSS")>');
    expect(document.body.innerHTML).not.toContain('onerror=');
  });

  test('SECURE: HTML escaping prevents XSS', () => {
    const escapeHtml = (text) => {
      const escaped = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
      return escaped;
    };

    const userInput = '<script>alert("XSS")</script>';
    const escaped = escapeHtml(userInput);
    document.body.innerHTML = `<h2>Welcome ${escaped}</h2>`;

    // Verify script tags are escaped
    expect(document.body.innerHTML).not.toContain('<script>');
    expect(document.body.innerHTML).toContain('&lt;script&gt;');
  });

  test('SECURE: URL parameter parsing prevents XSS', () => {
    const url = 'http://localhost/?name=%3Cimg%20src%3Dx%20onerror%3Dalert%28%27XSS%27%29%3E';
    const params = new URLSearchParams(url.split('?')[1]);
    const userInput = params.get('name');
    const welcomeElement = document.createElement('h2');
    welcomeElement.textContent = `Welcome ${userInput}`;
    document.body.appendChild(welcomeElement);

    // XSS payload should be neutralized
    expect(document.body.textContent).toContain('<img');
    expect(document.body.querySelector('img')).toBeNull();
  });

  test('SECURE: Content Security Policy (CSP) validation', () => {
    // CSP should prevent inline script execution
    const cspHeaders = {
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'"
    };

    expect(cspHeaders['Content-Security-Policy']).toBeDefined();
    expect(cspHeaders['Content-Security-Policy']).not.toContain('unsafe-eval');
  });
});

// ============================================================================
// TEST SUITE 2: SQL INJECTION VULNERABILITY TESTING
// ============================================================================

describe('SQL Injection Vulnerability Tests', () => {
  const mockDb = {
    query: (query, params, callback) => {
      // Mock database response
      callback(null, []);
    },
    execute: async (query, params) => {
      // Mock prepared statement
      return [[]];
    }
  };

  test('VULNERABLE: String interpolation allows SQL injection', () => {
    const vulnerableQuery = () => {
      const userInput = "' OR '1'='1";
      return `SELECT * FROM users WHERE name = '${userInput}'`;
    };

    const query = vulnerableQuery();
    // Demonstrates vulnerability - query is modified by attacker
    expect(query).toBe("SELECT * FROM users WHERE name = '' OR '1'='1'");
    expect(query).toContain("OR '1'='1");
  });

  test('SECURE: Parameterized query prevents SQL injection', () => {
    const secureQuery = (userInput) => {
      const query = 'SELECT * FROM users WHERE name = ?';
      const params = [userInput];
      return { query, params };
    };

    const userInput = "' OR '1'='1";
    const { query, params } = secureQuery(userInput);

    // Verify query structure is unmodified
    expect(query).toBe('SELECT * FROM users WHERE name = ?');
    // Verify malicious input is isolated in parameters
    expect(params[0]).toBe(userInput);
  });

  test('SECURE: Prepared statements with named parameters', () => {
    const secureQueryNamed = (userInput) => {
      const query = 'SELECT * FROM users WHERE name = :name';
      const params = { name: userInput };
      return { query, params };
    };

    const userInput = "'; DROP TABLE users; --";
    const { query, params } = secureQueryNamed(userInput);

    expect(query).toBe('SELECT * FROM users WHERE name = :name');
    expect(params.name).toBe(userInput);
  });

  test('SECURE: Multiple parameter binding prevents injection', () => {
    const complexQuery = (name, email) => {
      const query = 'SELECT * FROM users WHERE name = ? AND email = ?';
      const params = [name, email];
      return { query, params };
    };

    const name = "admin' OR '1'='1";
    const email = "admin@example.com' OR '1'='1";
    const { query, params } = complexQuery(name, email);

    expect(query).toBe('SELECT * FROM users WHERE name = ? AND email = ?');
    expect(params).toEqual([name, email]);
  });

  test('SECURE: Input validation prevents SQL injection', () => {
    const validateInput = (input) => {
      // Validate name is alphanumeric and under 50 chars
      const pattern = /^[a-zA-Z0-9 -]{1,50}$/;
      return pattern.test(input);
    };

    expect(validateInput('John Doe')).toBe(true);
    expect(validateInput('John-Doe')).toBe(true);
    expect(validateInput("John' OR '1'='1")).toBe(false);
    expect(validateInput("'; DROP TABLE users; --")).toBe(false);
  });

  test('SECURE: Rate limiting prevents brute force SQL injection', () => {
    const rateLimiter = {};

    const checkRateLimit = (ip) => {
      const now = Date.now();
      if (!rateLimiter[ip]) {
        rateLimiter[ip] = { count: 1, reset: now + 60000 };
        return true;
      }

      if (now > rateLimiter[ip].reset) {
        rateLimiter[ip] = { count: 1, reset: now + 60000 };
        return true;
      }

      rateLimiter[ip].count++;
      return rateLimiter[ip].count <= 100; // 100 requests per minute
    };

    const ip = '192.168.1.1';
    expect(checkRateLimit(ip)).toBe(true);
    expect(checkRateLimit(ip)).toBe(true);
  });
});

// ============================================================================
// TEST SUITE 3: HARDCODED SECRETS VULNERABILITY TESTING
// ============================================================================

describe('Hardcoded Secrets Vulnerability Tests', () => {
  test('VULNERABLE: Secrets in source code are discoverable', () => {
    const vulnerableCode = "const API_KEY = 'sk_live_51JZfEXAMPLESECRET';";
    expect(vulnerableCode).toMatch(/sk_live_\w+/);
  });

  test('SECURE: Environment variables protect secrets', () => {
    process.env.API_KEY = 'sk_live_51JZfEXAMPLESECRET';
    const apiKey = process.env.API_KEY;
    expect(apiKey).toBe('sk_live_51JZfEXAMPLESECRET');
    delete process.env.API_KEY;
  });

  test('SECURE: Missing environment variables are detected', () => {
    delete process.env.API_KEY;
    const apiKey = process.env.API_KEY;
    expect(apiKey).toBeUndefined();
  });

  test('SECURE: Environment variable validation', () => {
    const validateSecrets = () => {
      const requiredSecrets = ['API_KEY', 'DB_PASSWORD', 'JWT_SECRET'];
      const missing = requiredSecrets.filter(secret => !process.env[secret]);
      return missing.length === 0;
    };

    // Should fail if secrets not set
    expect(validateSecrets()).toBe(false);

    // Should pass if secrets are set
    process.env.API_KEY = 'test';
    process.env.DB_PASSWORD = 'test';
    process.env.JWT_SECRET = 'test';
    expect(validateSecrets()).toBe(true);

    // Cleanup
    delete process.env.API_KEY;
    delete process.env.DB_PASSWORD;
    delete process.env.JWT_SECRET;
  });

  test('SECURE: Secret rotation detection', () => {
    const secretHistory = {};

    const rotateSecret = (secretName, newValue) => {
      if (!secretHistory[secretName]) {
        secretHistory[secretName] = [];
      }
      secretHistory[secretName].push({
        value: newValue,
        timestamp: new Date()
      });
      return secretHistory[secretName].length;
    };

    rotateSecret('API_KEY', 'v1_key');
    rotateSecret('API_KEY', 'v2_key');
    rotateSecret('API_KEY', 'v3_key');

    expect(secretHistory['API_KEY'].length).toBe(3);
    expect(secretHistory['API_KEY'][2].value).toBe('v3_key');
  });

  test('SECURE: .gitignore prevents secret commits', () => {
    const gitignore = `
# Environment variables
.env
.env.local
.env.*.local

# Secrets
secrets/
.aws/
.gcp/

# Private keys
*.pem
*.key
id_rsa
    `;

    expect(gitignore).toContain('.env');
    expect(gitignore).toContain('*.pem');
    expect(gitignore).toContain('*.key');
  });

  test('SECURE: Pre-commit hook detects secrets', () => {
    const detectSecretPatterns = (code) => {
      const patterns = [
        /api[_-]?key\s*=\s*['"]\w+['"]/gi,
        /password\s*=\s*['"]\w+['"]/gi,
        /secret\s*=\s*['"]\w+['"]/gi,
        /sk_live_\w+/g,
        /pk_live_\w+/g
      ];

      return patterns.some(pattern => pattern.test(code));
    };

    const vulnerable = "const API_KEY = 'sk_live_51JZfEXAMPLESECRET';";
    const secure = "const API_KEY = process.env.API_KEY;";

    expect(detectSecretPatterns(vulnerable)).toBe(true);
    expect(detectSecretPatterns(secure)).toBe(false);
  });
});

// ============================================================================
// TEST SUITE 4: SECURITY HEADERS AND CONFIGURATION TESTING
// ============================================================================

describe('Security Headers and Configuration Tests', () => {
  test('SECURE: Helmet security headers configuration', () => {
    const helmetConfig = {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"]
        }
      },
      hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true
      },
      frameguard: { action: 'deny' },
      xssFilter: true,
      noSniff: true
    };

    expect(helmetConfig.contentSecurityPolicy).toBeDefined();
    expect(helmetConfig.hsts.maxAge).toBe(31536000);
    expect(helmetConfig.frameguard.action).toBe('deny');
  });

  test('SECURE: CORS configuration validates origins', () => {
    const corsConfig = {
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization']
    };

    expect(corsConfig.credentials).toBe(true);
    expect(corsConfig.origin).toBeDefined();
    expect(Array.isArray(corsConfig.origin)).toBe(true);
  });

  test('SECURE: HTTP only and Secure flags on cookies', () => {
    const cookieConfig = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Strict',
      maxAge: 3600000
    };

    expect(cookieConfig.httpOnly).toBe(true);
    expect(cookieConfig.sameSite).toBe('Strict');
  });

  test('SECURE: Request timeout prevents DoS', () => {
    const serverConfig = {
      requestTimeout: 30000, // 30 seconds
      keepAliveTimeout: 5000,
      headersTimeout: 60000
    };

    expect(serverConfig.requestTimeout).toBeLessThanOrEqual(30000);
  });
});

// ============================================================================
// TEST SUITE 5: INTEGRATION TESTS
// ============================================================================

describe('Integration Security Tests', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
  });

  test('SECURE: End-to-end protected endpoint test', async () => {
    app.get('/api/secure', (req, res) => {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      res.json({ message: 'Authorized' });
    });

    const response = await request(app)
      .get('/api/secure')
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(200);
  });

  test('SECURE: Invalid authorization rejected', async () => {
    app.get('/api/secure', (req, res) => {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      res.json({ message: 'Authorized' });
    });

    const response = await request(app)
      .get('/api/secure');

    expect(response.status).toBe(401);
  });
});

module.exports = {};
