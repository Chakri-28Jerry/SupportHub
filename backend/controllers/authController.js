const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateRegister, validateLogin } = require('../utils/validators');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

const sendAuth = (res, status, user, message) =>
  res.status(status).json({ success: true, message, data: { user, token: signToken(user) } });

// POST /api/auth/register  (always creates role "user")
exports.register = asyncHandler(async (req, res) => {
  // `role` in the body is deliberately ignored: no public admin registration.
  const { username, email, password } = validateRegister(req.body);
  if (await User.findOne({ email })) throw new ApiError(409, 'Email is already registered');
  const user = await User.create({ username, email, password, role: 'user' });
  sendAuth(res, 201, user, 'Registration successful');
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = validateLogin(req.body);
  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email / wrong password to avoid account enumeration.
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  sendAuth(res, 200, user, 'Login successful');
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

// POST /api/auth/logout  (JWTs are stateless; the client discards the token)
exports.logout = asyncHandler(async (_req, res) => {
  res.json({ success: true, message: 'Logged out' });
});

const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

/**
 * POST /api/auth/setup-admin
 * One-time administrator bootstrap. Requires the ADMIN_SETUP_SECRET env var and
 * a matching `x-setup-secret` header. Once any admin exists the route is dead (404).
 */
exports.setupAdmin = asyncHandler(async (req, res) => {
  const secret = process.env.ADMIN_SETUP_SECRET;
  if (!secret) throw new ApiError(404, 'Route not found');
  if (await User.exists({ role: 'admin' })) throw new ApiError(404, 'Route not found');
  if (!safeEqual(req.headers['x-setup-secret'] || '', secret)) throw new ApiError(403, 'Invalid setup secret');

  const { username, email, password } = validateRegister(req.body);
  if (await User.findOne({ email })) throw new ApiError(409, 'Email is already registered');
  const admin = await User.create({ username, email, password, role: 'admin' });
  sendAuth(res, 201, admin, 'Administrator created. Setup route is now disabled.');
});
