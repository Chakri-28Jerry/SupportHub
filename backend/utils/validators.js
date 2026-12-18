const mongoose = require('mongoose');
const ApiError = require('./ApiError');
const { CATEGORIES, PRIORITIES, STATUSES } = require('./constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[A-Za-z0-9_.-]+$/;

const isString = (v) => typeof v === 'string';

const fail = (errors) => {
  if (errors.length) throw new ApiError(400, 'Validation failed', errors);
};

const isValidObjectId = (id) => isString(id) && mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);

const assertObjectId = (id, label = 'id') => {
  if (!isValidObjectId(id)) throw new ApiError(400, `Invalid ${label}`);
};

const validateRegister = (body = {}) => {
  const errors = [];
  const username = isString(body.username) ? body.username.trim() : '';
  const email = isString(body.email) ? body.email.trim().toLowerCase() : '';
  const password = isString(body.password) ? body.password : '';

  if (username.length < 3 || username.length > 30) errors.push('Username must be 3-30 characters');
  else if (!USERNAME_RE.test(username)) errors.push('Username may contain only letters, numbers, ".", "_" and "-"');

  if (!EMAIL_RE.test(email)) errors.push('A valid email is required');

  if (password.length < 8 || password.length > 72) errors.push('Password must be 8-72 characters');
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.push('Password must contain at least one letter and one number');

  fail(errors);
  return { username, email, password };
};

const validateLogin = (body = {}) => {
  const email = isString(body.email) ? body.email.trim().toLowerCase() : '';
  const password = isString(body.password) ? body.password : '';
  const errors = [];
  if (!EMAIL_RE.test(email)) errors.push('A valid email is required');
  if (!password) errors.push('Password is required');
  fail(errors);
  return { email, password };
};

/**
 * Validates ticket fields. `partial` skips required checks (for updates).
 * Only returns keys that were provided and valid.
 */
const validateTicketFields = (body = {}, { partial = false } = {}) => {
  const errors = [];
  const out = {};

  if (!partial || body.title !== undefined) {
    const title = isString(body.title) ? body.title.trim() : '';
    if (title.length < 3 || title.length > 120) errors.push('Title must be 3-120 characters');
    else out.title = title;
  }
  if (!partial || body.description !== undefined) {
    const description = isString(body.description) ? body.description.trim() : '';
    if (description.length < 10 || description.length > 2000) errors.push('Description must be 10-2000 characters');
    else out.description = description;
  }
  if (!partial || body.category !== undefined) {
    if (!CATEGORIES.includes(body.category)) errors.push(`Category must be one of: ${CATEGORIES.join(', ')}`);
    else out.category = body.category;
  }
  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}`);
    else out.priority = body.priority;
  }
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) errors.push(`Status must be one of: ${STATUSES.join(', ')}`);
    else out.status = body.status;
  }
  if (body.assignedTo !== undefined) {
    if (body.assignedTo !== null && !isValidObjectId(body.assignedTo)) errors.push('assignedTo must be a valid user id or null');
    else out.assignedTo = body.assignedTo;
  }

  fail(errors);
  return out;
};

const validateComment = (body = {}) => {
  const text = isString(body.text) ? body.text.trim() : '';
  if (!text || text.length > 1000) throw new ApiError(400, 'Validation failed', ['Comment must be 1-1000 characters']);
  return { text };
};

const validateEnum = (value, allowed, label) => {
  if (!allowed.includes(value)) throw new ApiError(400, 'Validation failed', [`${label} must be one of: ${allowed.join(', ')}`]);
  return value;
};

module.exports = {
  isValidObjectId,
  assertObjectId,
  validateRegister,
  validateLogin,
  validateTicketFields,
  validateComment,
  validateEnum,
};
