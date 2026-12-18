process.env.JWT_SECRET = 'unit_test_secret_value_123456';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const {
  validateRegister, validateLogin, validateTicketFields, validateComment, isValidObjectId,
} = require('../utils/validators');
const { buildTicketFilter, parsePagination, escapeRegex } = require('../utils/query');
const { authorize } = require('../middleware/authMiddleware');
const { errorHandler } = require('../middleware/errorMiddleware');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');

describe('validators', () => {
  test('register accepts valid input and normalises email', () => {
    expect(validateRegister({ username: 'chakri', email: ' Chakri@Test.COM ', password: 'abcd1234' }))
      .toEqual({ username: 'chakri', email: 'chakri@test.com', password: 'abcd1234' });
  });
  test('register rejects bad username/email/password', () => {
    expect(() => validateRegister({ username: 'a', email: 'x', password: '123' })).toThrow(ApiError);
    try { validateRegister({ username: 'a', email: 'x', password: '123' }); } catch (e) {
      expect(e.statusCode).toBe(400);
      expect(e.errors.length).toBe(3);
    }
  });
  test('register rejects password without a number', () => {
    expect(() => validateRegister({ username: 'chakri', email: 'a@b.co', password: 'onlyletters' })).toThrow();
  });
  test('login requires email and password', () => {
    expect(() => validateLogin({})).toThrow();
    expect(validateLogin({ email: 'A@b.co', password: 'x' }).email).toBe('a@b.co');
  });
  test('ticket validation enforces enums and lengths', () => {
    const ok = { title: 'Cannot login', description: 'I cannot login since yesterday', category: 'Account Issues' };
    expect(validateTicketFields(ok)).toMatchObject(ok);
    expect(() => validateTicketFields({ ...ok, category: 'Nope' })).toThrow();
    expect(() => validateTicketFields({ ...ok, title: 'x' })).toThrow();
    expect(() => validateTicketFields({ ...ok, priority: 'Urgent' })).toThrow();
  });
  test('partial ticket validation only checks provided fields', () => {
    expect(validateTicketFields({ status: 'Resolved' }, { partial: true })).toEqual({ status: 'Resolved' });
    expect(() => validateTicketFields({ status: 'Done' }, { partial: true })).toThrow();
  });
  test('comment validation', () => {
    expect(validateComment({ text: '  hi ' })).toEqual({ text: 'hi' });
    expect(() => validateComment({ text: '   ' })).toThrow();
    expect(() => validateComment({ text: 'a'.repeat(1001) })).toThrow();
  });
  test('ObjectId validation', () => {
    expect(isValidObjectId(new mongoose.Types.ObjectId().toString())).toBe(true);
    expect(isValidObjectId('123')).toBe(false);
    expect(isValidObjectId({ $ne: null })).toBe(false);
  });
});

describe('query helpers', () => {
  test('buildTicketFilter escapes regex and validates enums', () => {
    const f = buildTicketFilter({ search: 'a.*b', status: 'Pending', priority: 'High' }, { createdBy: 'x' });
    expect(f.status).toBe('Pending');
    expect(f.createdBy).toBe('x');
    expect(f.$or[0].title.source).toBe(escapeRegex('a.*b'));
    expect(() => buildTicketFilter({ status: 'bogus' })).toThrow();
  });
  test('parsePagination clamps values', () => {
    expect(parsePagination({ page: '-3', limit: '9999' })).toEqual({ page: 1, limit: 100, skip: 0 });
    expect(parsePagination({ page: '3', limit: '5' })).toEqual({ page: 3, limit: 5, skip: 10 });
  });
});

describe('middleware', () => {
  test('authorize blocks wrong role with 403', () => {
    const next = jest.fn();
    authorize('admin')({ user: { role: 'user' } }, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });
  test('authorize allows admin', () => {
    const next = jest.fn();
    authorize('admin')({ user: { role: 'admin' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
  test('errorHandler maps duplicate key, cast and ApiError', () => {
    const res = () => { const r = {}; r.status = jest.fn(() => r); r.json = jest.fn(() => r); return r; };
    let r = res();
    errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, r, () => {});
    expect(r.status).toHaveBeenCalledWith(409);
    r = res();
    errorHandler({ name: 'CastError', path: '_id' }, {}, r, () => {});
    expect(r.status).toHaveBeenCalledWith(400);
    r = res();
    errorHandler(new ApiError(404, 'nope'), {}, r, () => {});
    expect(r.json).toHaveBeenCalledWith({ success: false, message: 'nope' });
  });
  test('500 errors do not leak internals', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const r = {}; r.status = jest.fn(() => r); r.json = jest.fn(() => r);
    errorHandler(new Error('secret db string mongodb+srv://u:p@x'), {}, r, () => {});
    expect(r.json.mock.calls[0][0].message).toBe('Internal server error');
    spy.mockRestore();
  });
});

describe('User model', () => {
  test('toJSON strips password', () => {
    const u = new User({ username: 'abc', email: 'a@b.co', password: 'secret123' });
    expect(u.toJSON().password).toBeUndefined();
  });
  test('expired JWT is rejected by jsonwebtoken', () => {
    const t = jwt.sign({ id: 'x' }, process.env.JWT_SECRET, { expiresIn: -10 });
    expect(() => jwt.verify(t, process.env.JWT_SECRET)).toThrow(/expired/);
  });
});
