/**
 * Integration tests: real Express app + real MongoDB (in-memory server).
 * Run with: npm test
 */
process.env.JWT_SECRET = 'integration_test_secret_123456';
process.env.NODE_ENV = 'test';
process.env.ADMIN_SETUP_SECRET = 'setup_secret_for_tests_12345';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');

let mongod;
let admin; // { token, user }
let alice;
let bob;

const registerUser = async (username, email) => {
  const res = await request(app).post('/api/auth/register').send({ username, email, password: 'Passw0rd123' });
  return { token: res.body.data.token, user: res.body.data.user, res };
};
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const validTicket = (over = {}) => ({
  title: 'Cannot access billing page',
  description: 'The billing page shows an error every time I open it.',
  category: 'Billing',
  priority: 'High',
  ...over,
});

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all([User.init(), Ticket.init(), Comment.init()]); // build unique indexes
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('health', () => {
  test('GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('connected');
  });
  test('unknown route returns JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('auth', () => {
  test('registration succeeds, hashes password, never returns hash', async () => {
    alice = await registerUser('alice', 'alice@test.com');
    expect(alice.res.status).toBe(201);
    expect(alice.user.password).toBeUndefined();
    expect(alice.user.role).toBe('user');
    const dbUser = await User.findOne({ email: 'alice@test.com' }).select('+password');
    expect(dbUser.password).not.toBe('Passw0rd123');
    expect(dbUser.password).toMatch(/^\$2[aby]\$/);
    bob = await registerUser('bob', 'bob@test.com');
  });
  test('duplicate email is rejected with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'alice2', email: 'ALICE@test.com', password: 'Passw0rd123' });
    expect(res.status).toBe(409);
    expect(await User.countDocuments({ email: 'alice@test.com' })).toBe(1);
  });
  test('invalid registration input returns 400 with details', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'a', email: 'bad', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
  test('public registration cannot create an admin', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'evil', email: 'evil@test.com', password: 'Passw0rd123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('user');
  });
  test('login success and failure', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'alice@test.com', password: 'Passw0rd123' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();
    const bad = await request(app).post('/api/auth/login').send({ email: 'alice@test.com', password: 'wrongpass1' });
    expect(bad.status).toBe(401);
    const unknown = await request(app).post('/api/auth/login').send({ email: 'ghost@test.com', password: 'wrongpass1' });
    expect(unknown.status).toBe(401);
    expect(unknown.body.message).toBe(bad.body.message);
  });
  test('GET /me requires a valid token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth('garbage'))).status).toBe(401);
    const ok = await request(app).get('/api/auth/me').set(auth(alice.token));
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.email).toBe('alice@test.com');
    expect(ok.body.data.user.password).toBeUndefined();
  });
  test('expired token is rejected', async () => {
    const expired = jwt.sign({ id: alice.user._id }, process.env.JWT_SECRET, { expiresIn: -5 });
    const res = await request(app).get('/api/auth/me').set(auth(expired));
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });
  test('token signed with wrong secret is rejected', async () => {
    const forged = jwt.sign({ id: alice.user._id, role: 'admin' }, 'another_secret_value_xxxxx');
    expect((await request(app).get('/api/auth/me').set(auth(forged))).status).toBe(401);
  });
  test('logout works for authenticated user', async () => {
    const res = await request(app).post('/api/auth/logout').set(auth(alice.token));
    expect(res.status).toBe(200);
  });
});

describe('admin bootstrap', () => {
  test('rejects wrong secret', async () => {
    const res = await request(app).post('/api/auth/setup-admin').set('x-setup-secret', 'wrong').send({ username: 'root', email: 'root@test.com', password: 'Passw0rd123' });
    expect(res.status).toBe(403);
  });
  test('creates the first admin with the right secret', async () => {
    const res = await request(app).post('/api/auth/setup-admin').set('x-setup-secret', process.env.ADMIN_SETUP_SECRET).send({ username: 'root', email: 'root@test.com', password: 'Passw0rd123' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('admin');
    admin = { token: res.body.data.token, user: res.body.data.user };
  });
  test('route is disabled once an admin exists', async () => {
    const res = await request(app).post('/api/auth/setup-admin').set('x-setup-secret', process.env.ADMIN_SETUP_SECRET).send({ username: 'root2', email: 'root2@test.com', password: 'Passw0rd123' });
    expect(res.status).toBe(404);
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);
  });
});

describe('tickets', () => {
  let t1;
  test('create ticket persists to DB with generated unique ID', async () => {
    const res = await request(app).post('/api/tickets').set(auth(alice.token)).send(validTicket());
    expect(res.status).toBe(201);
    t1 = res.body.data.ticket;
    expect(t1.ticketId).toMatch(/^TKT-\d{6}$/);
    expect(t1.status).toBe('Pending');
    const db = await Ticket.findById(t1._id);
    expect(db).not.toBeNull();
    expect(String(db.createdBy)).toBe(alice.user._id);
  });
  test('concurrent creates yield unique ticket IDs', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) =>
      request(app).post('/api/tickets').set(auth(bob.token)).send(validTicket({ title: `Concurrent ticket ${i}` }))));
    results.forEach((r) => expect(r.status).toBe(201));
    const ids = results.map((r) => r.body.data.ticket.ticketId);
    expect(new Set(ids).size).toBe(8);
  });
  test('validation errors on create', async () => {
    const res = await request(app).post('/api/tickets').set(auth(alice.token)).send({ title: 'x' });
    expect(res.status).toBe(400);
  });
  test('create requires auth', async () => {
    expect((await request(app).post('/api/tickets').send(validTicket())).status).toBe(401);
  });
  test('user lists only own tickets', async () => {
    const res = await request(app).get('/api/tickets').set(auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data.tickets.every((t) => t.createdBy._id === alice.user._id)).toBe(true);
    expect(res.body.data.pagination.total).toBe(1);
  });
  test('get one ticket', async () => {
    const res = await request(app).get(`/api/tickets/${t1._id}`).set(auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data.ticket.title).toBe(t1.title);
  });
  test('invalid ObjectId -> 400, missing -> 404', async () => {
    expect((await request(app).get('/api/tickets/not-an-id').set(auth(alice.token))).status).toBe(400);
    expect((await request(app).get(`/api/tickets/${new mongoose.Types.ObjectId()}`).set(auth(alice.token))).status).toBe(404);
  });
  test('user cannot read/update/delete another user\'s ticket', async () => {
    expect((await request(app).get(`/api/tickets/${t1._id}`).set(auth(bob.token))).status).toBe(404);
    expect((await request(app).put(`/api/tickets/${t1._id}`).set(auth(bob.token)).send({ title: 'hacked title' })).status).toBe(404);
    expect((await request(app).delete(`/api/tickets/${t1._id}`).set(auth(bob.token))).status).toBe(404);
    expect(await Ticket.exists({ _id: t1._id })).toBeTruthy();
  });
  test('owner can edit allowed fields', async () => {
    const res = await request(app).put(`/api/tickets/${t1._id}`).set(auth(alice.token)).send({ title: 'Billing page error' });
    expect(res.status).toBe(200);
    expect((await Ticket.findById(t1._id)).title).toBe('Billing page error');
  });
  test('owner cannot change status/priority/assignedTo', async () => {
    for (const body of [{ status: 'Resolved' }, { priority: 'Low' }, { assignedTo: admin.user._id }]) {
      const res = await request(app).put(`/api/tickets/${t1._id}`).set(auth(alice.token)).send(body);
      expect(res.status).toBe(403);
    }
    expect((await Ticket.findById(t1._id)).status).toBe('Pending');
  });
  test('search, filter by status/priority, and pagination', async () => {
    await request(app).post('/api/tickets').set(auth(alice.token)).send(validTicket({ title: 'Password reset email missing', category: 'Account Issues', priority: 'Low' }));
    await request(app).post('/api/tickets').set(auth(alice.token)).send(validTicket({ title: 'Invoice duplicated', priority: 'Medium' }));
    const search = await request(app).get('/api/tickets?search=password').set(auth(alice.token));
    expect(search.body.data.tickets).toHaveLength(1);
    const byPriority = await request(app).get('/api/tickets?priority=Low').set(auth(alice.token));
    expect(byPriority.body.data.tickets.every((t) => t.priority === 'Low')).toBe(true);
    const byStatus = await request(app).get('/api/tickets?status=Resolved').set(auth(alice.token));
    expect(byStatus.body.data.tickets).toHaveLength(0);
    const page = await request(app).get('/api/tickets?limit=2&page=2').set(auth(alice.token));
    expect(page.body.data.tickets).toHaveLength(1);
    expect(page.body.data.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect((await request(app).get('/api/tickets?status=bogus').set(auth(alice.token))).status).toBe(400);
  });
  test('regex special characters in search are safe', async () => {
    const res = await request(app).get('/api/tickets?search=(%2B*').set(auth(alice.token));
    expect(res.status).toBe(200);
  });
  test('own stats endpoint', async () => {
    const res = await request(app).get('/api/tickets/stats').set(auth(alice.token));
    expect(res.body.data.stats).toEqual({ total: 3, pending: 3, inProgress: 0, resolved: 0 });
  });
  test('owner deletes ticket; ticket and its comments are removed from DB', async () => {
    const created = await request(app).post('/api/tickets').set(auth(alice.token)).send(validTicket({ title: 'Delete me please' }));
    const id = created.body.data.ticket._id;
    await request(app).post(`/api/comments/${id}`).set(auth(alice.token)).send({ text: 'a comment' });
    expect(await Comment.countDocuments({ ticket: id })).toBe(1);
    const del = await request(app).delete(`/api/tickets/${id}`).set(auth(alice.token));
    expect(del.status).toBe(200);
    expect(await Ticket.exists({ _id: id })).toBeNull();
    expect(await Comment.countDocuments({ ticket: id })).toBe(0);
  });
});

describe('comments', () => {
  let ticket;
  beforeAll(async () => {
    ticket = (await request(app).post('/api/tickets').set(auth(alice.token)).send(validTicket({ title: 'Comment thread ticket' }))).body.data.ticket;
  });
  test('owner and admin can add comments; author + timestamp are returned', async () => {
    const a = await request(app).post(`/api/comments/${ticket._id}`).set(auth(alice.token)).send({ text: 'Any update?' });
    expect(a.status).toBe(201);
    expect(a.body.data.comment.user.username).toBe('alice');
    expect(a.body.data.comment.createdAt).toBeTruthy();
    const b = await request(app).post(`/api/comments/${ticket._id}`).set(auth(admin.token)).send({ text: 'Looking into it.' });
    expect(b.status).toBe(201);
    expect(b.body.data.comment.user.role).toBe('admin');
  });
  test('comments are listed in chronological order', async () => {
    const res = await request(app).get(`/api/comments/${ticket._id}`).set(auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data.comments.map((c) => c.text)).toEqual(['Any update?', 'Looking into it.']);
    expect(await Comment.countDocuments({ ticket: ticket._id })).toBe(2);
  });
  test('other users cannot read or write comments', async () => {
    expect((await request(app).get(`/api/comments/${ticket._id}`).set(auth(bob.token))).status).toBe(404);
    expect((await request(app).post(`/api/comments/${ticket._id}`).set(auth(bob.token)).send({ text: 'hi' })).status).toBe(404);
  });
  test('empty comment and invalid ticket id are rejected', async () => {
    expect((await request(app).post(`/api/comments/${ticket._id}`).set(auth(alice.token)).send({ text: '  ' })).status).toBe(400);
    expect((await request(app).get('/api/comments/xyz').set(auth(alice.token))).status).toBe(400);
  });
});

describe('admin APIs & authorization', () => {
  let ticket;
  beforeAll(async () => {
    ticket = (await request(app).post('/api/tickets').set(auth(alice.token)).send(validTicket({ title: 'Admin workflow ticket' }))).body.data.ticket;
  });
  test('regular users cannot reach admin APIs', async () => {
    for (const path of ['/api/admin/dashboard', '/api/admin/tickets', '/api/admin/users']) {
      expect((await request(app).get(path).set(auth(alice.token))).status).toBe(403);
      expect((await request(app).get(path)).status).toBe(401);
    }
    expect((await request(app).patch(`/api/admin/tickets/${ticket._id}/status`).set(auth(alice.token)).send({ status: 'Resolved' })).status).toBe(403);
  });
  test('dashboard returns counts consistent with the database', async () => {
    const res = await request(app).get('/api/admin/dashboard').set(auth(admin.token));
    expect(res.status).toBe(200);
    const s = res.body.data.stats;
    expect(s.total).toBe(await Ticket.countDocuments());
    expect(s.users).toBe(await User.countDocuments());
    expect(s.pending + s.inProgress + s.resolved).toBe(s.total);
  });
  test('admin lists all tickets and users', async () => {
    const t = await request(app).get('/api/admin/tickets?limit=100').set(auth(admin.token));
    expect(t.body.data.pagination.total).toBe(await Ticket.countDocuments());
    const u = await request(app).get('/api/admin/users').set(auth(admin.token));
    expect(u.body.data.users.every((x) => x.password === undefined)).toBe(true);
    expect(u.body.data.users.find((x) => x.username === 'alice').ticketCount).toBeGreaterThan(0);
  });
  test('admin updates status, priority, assignment; history is recorded', async () => {
    const s = await request(app).patch(`/api/admin/tickets/${ticket._id}/status`).set(auth(admin.token)).send({ status: 'In Progress' });
    expect(s.status).toBe(200);
    const p = await request(app).patch(`/api/admin/tickets/${ticket._id}/priority`).set(auth(admin.token)).send({ priority: 'Low' });
    expect(p.status).toBe(200);
    const a = await request(app).patch(`/api/admin/tickets/${ticket._id}/assign`).set(auth(admin.token)).send({ assignedTo: admin.user._id });
    expect(a.status).toBe(200);
    expect(a.body.data.ticket.assignedTo.username).toBe('root');
    const db = await Ticket.findById(ticket._id);
    expect(db.status).toBe('In Progress');
    expect(db.priority).toBe('Low');
    expect(String(db.assignedTo)).toBe(admin.user._id);
    expect(db.history.map((h) => h.action)).toEqual(['created', 'status', 'priority', 'assigned']);
  });
  test('admin can resolve, then filter by status', async () => {
    await request(app).patch(`/api/admin/tickets/${ticket._id}/status`).set(auth(admin.token)).send({ status: 'Resolved' });
    const res = await request(app).get('/api/admin/tickets?status=Resolved').set(auth(admin.token));
    expect(res.body.data.tickets.map((t) => t._id)).toContain(ticket._id);
  });
  test('resolved ticket can no longer be edited by its owner, but owner can still read it', async () => {
    expect((await request(app).put(`/api/tickets/${ticket._id}`).set(auth(alice.token)).send({ title: 'try editing' })).status).toBe(400);
    expect((await request(app).get(`/api/tickets/${ticket._id}`).set(auth(alice.token))).status).toBe(200);
  });
  test('invalid enum / assignee / id are rejected', async () => {
    expect((await request(app).patch(`/api/admin/tickets/${ticket._id}/status`).set(auth(admin.token)).send({ status: 'Done' })).status).toBe(400);
    expect((await request(app).patch(`/api/admin/tickets/${ticket._id}/assign`).set(auth(admin.token)).send({ assignedTo: alice.user._id })).status).toBe(400);
    expect((await request(app).patch(`/api/admin/tickets/${ticket._id}/assign`).set(auth(admin.token)).send({ assignedTo: 'bad' })).status).toBe(400);
    expect((await request(app).patch('/api/admin/tickets/bad/status').set(auth(admin.token)).send({ status: 'Pending' })).status).toBe(400);
    expect((await request(app).patch(`/api/admin/tickets/${new mongoose.Types.ObjectId()}/status`).set(auth(admin.token)).send({ status: 'Pending' })).status).toBe(404);
  });
  test('admin can unassign', async () => {
    const res = await request(app).patch(`/api/admin/tickets/${ticket._id}/assign`).set(auth(admin.token)).send({ assignedTo: null });
    expect(res.status).toBe(200);
    expect((await Ticket.findById(ticket._id)).assignedTo).toBeNull();
  });
  test('admin can read and delete any ticket', async () => {
    expect((await request(app).get(`/api/tickets/${ticket._id}`).set(auth(admin.token))).status).toBe(200);
    expect((await request(app).delete(`/api/tickets/${ticket._id}`).set(auth(admin.token))).status).toBe(200);
    expect(await Ticket.exists({ _id: ticket._id })).toBeNull();
  });
  test('malformed JSON returns 400 JSON error', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
