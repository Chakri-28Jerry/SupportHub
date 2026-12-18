const rateLimit = require('express-rate-limit');

// Brute-force protection for auth endpoints. Disabled under test so suites are deterministic.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many attempts, please try again in 15 minutes' },
});

module.exports = { authLimiter };
