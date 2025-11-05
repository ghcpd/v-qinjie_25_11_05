/**
 * SECURITY CONFIGURATION MODULE
 * Helmet setup and security best practices for Express.js application
 * Usage: require('./security_config')(app);
 */

const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');

/**
 * Configure all security middleware for Express application
 * @param {Express.Application} app - Express application instance
 */
const configureSecurityMiddleware = (app) => {
  // ========================================================================
  // 1. HELMET - Set various HTTP headers for security
  // ========================================================================
  app.use(helmet({
    // Content Security Policy - prevents XSS and other injection attacks
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // Update to remove 'unsafe-inline' in production
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"]
      }
    },

    // Strict Transport Security - forces HTTPS
    hsts: {
      maxAge: 31536000, // 1 year in seconds
      includeSubDomains: true,
      preload: true
    },

    // X-Frame-Options - prevents clickjacking
    frameguard: {
      action: 'deny'
    },

    // X-Content-Type-Options - prevents MIME sniffing
    noSniff: true,

    // X-XSS-Protection - legacy XSS protection
    xssFilter: true,

    // Referrer-Policy - controls referrer information
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin'
    }
  }));

  // ========================================================================
  // 2. CORS - Cross-Origin Resource Sharing Configuration
  // ========================================================================
  const corsOptions = {
    // Whitelist allowed origins
    origin: process.env.ALLOWED_ORIGINS?.split(',') || [
      'http://localhost:3000',
      'http://localhost:3001'
    ],

    // Allow credentials in CORS requests
    credentials: true,

    // Allowed HTTP methods
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],

    // Allowed headers
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept'
    ],

    // Headers exposed to the client
    exposedHeaders: ['X-Total-Count', 'X-Page-Number'],

    // Preflight response cache time (in seconds)
    maxAge: 3600
  };

  app.use(cors(corsOptions));

  // ========================================================================
  // 3. BODY PARSER - With size limits to prevent DoS
  // ========================================================================
  app.use(express.json({
    limit: '10kb' // Limit JSON payload size
  }));

  app.use(express.urlencoded({
    limit: '10kb',
    extended: true
  }));

  // ========================================================================
  // 4. DATA SANITIZATION - Against NoSQL injection
  // ========================================================================
  // Removes $ and . from user input to prevent NoSQL injection
  app.use(mongoSanitize({
    replaceWith: '_',
    onSanitize: ({ req, key }) => {
      console.warn(`Potential NoSQL injection detected in ${key}`);
    }
  }));

  // ========================================================================
  // 5. XSS PROTECTION - Clean user input from XSS attacks
  // ========================================================================
  app.use(xss());

  // ========================================================================
  // 6. PARAMETER POLLUTION - Prevent HTTP Parameter Pollution (HPP)
  // ========================================================================
  app.use(hpp({
    whitelist: [
      'sort',
      'fields',
      'filter',
      'limit',
      'page'
    ]
  }));

  // ========================================================================
  // 7. RATE LIMITING - Prevent brute force and DoS attacks
  // ========================================================================

  // General rate limiter
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    skip: (req) => {
      // Skip rate limiting for health check endpoints
      return req.path === '/health';
    }
  });

  // Strict rate limiter for authentication endpoints
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 login attempts per windowMs
    message: 'Too many login attempts, please try again later.',
    skipSuccessfulRequests: true // Don't count successful requests
  });

  // Rate limiter for password reset
  const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // Limit to 3 requests per hour
    message: 'Too many password reset requests, please try again later.'
  });

  // Apply general rate limiter to all requests
  app.use('/api/', generalLimiter);

  // Export rate limiters for use in routes
  app._securityLimiters = {
    auth: authLimiter,
    passwordReset: passwordResetLimiter
  };

  // ========================================================================
  // 8. SECURITY HEADERS - Custom headers
  // ========================================================================
  app.use((req, res, next) => {
    // Remove powered by header
    res.removeHeader('X-Powered-By');

    // Custom security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');

    next();
  });

  // ========================================================================
  // 9. REQUEST LOGGING - Log security events
  // ========================================================================
  app.use((req, res, next) => {
    // Log suspicious patterns
    const suspiciousPatterns = [
      /union\s+select/i,
      /drop\s+table/i,
      /<script/i,
      /javascript:/i
    ];

    const logData = `${req.method} ${req.path}`;

    suspiciousPatterns.forEach(pattern => {
      if (pattern.test(logData)) {
        console.warn(`[SECURITY] Suspicious request: ${logData}`);
      }
    });

    next();
  });

  return app;
};

/**
 * Cookie configuration for secure session handling
 */
const getCookieConfig = () => {
  return {
    httpOnly: true, // Prevents JavaScript access to the cookie
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'Strict', // Prevents CSRF attacks
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    signed: true // Requires cookieParser middleware
  };
};

/**
 * Environment-based configuration
 */
const getEnvironmentConfig = () => {
  return {
    development: {
      logLevel: 'debug',
      corsCredentials: true,
      https: false
    },
    staging: {
      logLevel: 'info',
      corsCredentials: true,
      https: true
    },
    production: {
      logLevel: 'warn',
      corsCredentials: true,
      https: true
    }
  }[process.env.NODE_ENV || 'development'];
};

/**
 * Validate security configuration on startup
 */
const validateSecurityConfig = () => {
  const errors = [];

  // Check required environment variables
  if (!process.env.JWT_SECRET) {
    errors.push('JWT_SECRET environment variable is not set');
  }

  if (!process.env.API_KEY) {
    errors.push('API_KEY environment variable is not set');
  }

  if (process.env.NODE_ENV === 'production') {
    if (!process.env.HTTPS_ENABLED) {
      errors.push('HTTPS is not enabled in production');
    }

    if (!process.env.ALLOWED_ORIGINS) {
      errors.push('ALLOWED_ORIGINS is not configured for production');
    }
  }

  if (errors.length > 0) {
    console.error('[SECURITY] Configuration errors:');
    errors.forEach(error => console.error(`  - ${error}`));
    process.exit(1);
  }

  console.log('[SECURITY] Configuration validation passed');
};

/**
 * Express application initialization with all security measures
 */
const initializeSecureApp = (app) => {
  // Validate configuration first
  validateSecurityConfig();

  // Apply security middleware
  configureSecurityMiddleware(app);

  // Apply additional compression
  const compression = require('compression');
  app.use(compression());

  // Health check endpoint (not rate limited)
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return app;
};

/**
 * Export security utilities
 */
module.exports = {
  configureSecurityMiddleware,
  getCookieConfig,
  getEnvironmentConfig,
  validateSecurityConfig,
  initializeSecureApp,
  rateLimit,
  helmet,
  cors
};
