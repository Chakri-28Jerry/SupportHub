const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId, validateTicketFields } = require('../utils/validators');
const { parsePagination, pageMeta, buildTicketFilter } = require('../utils/query');

const ADMIN_ONLY_FIELDS = ['status', 'assignedTo', 'priority'];

const populate = (q) =>
  q.populate('createdBy', 'username email role').populate('assignedTo', 'username email role');

/** Loads a ticket and enforces ownership (admins may access everything). */
const loadAuthorizedTicket = async (id, user) => {
  assertObjectId(id, 'ticket id');
  const ticket = await Ticket.findById(id);
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  const isOwner = ticket.createdBy.equals(user._id);
  if (!isOwner && user.role !== 'admin') {
    // 404 rather than 403 so ticket existence is not leaked to other users.
    throw new ApiError(404, 'Ticket not found');
  }
  return ticket;
};

// POST /api/tickets
exports.createTicket = asyncHandler(async (req, res) => {
  const fields = validateTicketFields(req.body);
  // Users cannot set administrative fields at creation. Priority is allowed (it is the user's urgency hint).
  const ticket = new Ticket({
    title: fields.title,
    description: fields.description,
    category: fields.category,
    priority: fields.priority || 'Medium',
    createdBy: req.user._id,
  });
  ticket.log('created', req.user._id, null, 'Pending');
  await ticket.save();
  await ticket.populate([
    { path: 'createdBy', select: 'username email role' },
    { path: 'assignedTo', select: 'username email role' },
  ]);
  res.status(201).json({ success: true, message: 'Ticket created', data: { ticket } });
});

// GET /api/tickets  (own tickets; admins see all)
exports.getTickets = asyncHandler(async (req, res) => {
  const base = req.user.role === 'admin' ? {} : { createdBy: req.user._id };
  const filter = buildTicketFilter(req.query, base);
  const pg = parsePagination(req.query);
  const [tickets, total] = await Promise.all([
    populate(Ticket.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit)),
    Ticket.countDocuments(filter),
  ]);
  res.json({ success: true, data: { tickets, pagination: pageMeta(pg, total) } });
});

// GET /api/tickets/stats  (counts for the caller's own tickets)
exports.getMyStats = asyncHandler(async (req, res) => {
  const base = { createdBy: req.user._id };
  const [total, pending, inProgress, resolved] = await Promise.all([
    Ticket.countDocuments(base),
    Ticket.countDocuments({ ...base, status: 'Pending' }),
    Ticket.countDocuments({ ...base, status: 'In Progress' }),
    Ticket.countDocuments({ ...base, status: 'Resolved' }),
  ]);
  res.json({ success: true, data: { stats: { total, pending, inProgress, resolved } } });
});

// GET /api/tickets/:id
exports.getTicket = asyncHandler(async (req, res) => {
  const ticket = await loadAuthorizedTicket(req.params.id, req.user);
  await ticket.populate([
    { path: 'createdBy', select: 'username email role' },
    { path: 'assignedTo', select: 'username email role' },
    { path: 'history.by', select: 'username role' },
  ]);
  res.json({ success: true, data: { ticket } });
});

// PUT /api/tickets/:id
exports.updateTicket = asyncHandler(async (req, res) => {
  const ticket = await loadAuthorizedTicket(req.params.id, req.user);
  const isAdmin = req.user.role === 'admin';

  if (!isAdmin) {
    const attempted = ADMIN_ONLY_FIELDS.filter((f) => req.body[f] !== undefined);
    if (attempted.length) throw new ApiError(403, `You cannot change: ${attempted.join(', ')}`);
    if (ticket.status === 'Resolved') throw new ApiError(400, 'Resolved tickets can no longer be edited');
  }

  const fields = validateTicketFields(req.body, { partial: true });
  if (!Object.keys(fields).length) throw new ApiError(400, 'No valid fields to update');

  if (fields.assignedTo) {
    const assignee = await User.findById(fields.assignedTo);
    if (!assignee || assignee.role !== 'admin') throw new ApiError(400, 'Tickets can only be assigned to administrators');
  }

  for (const key of ['title', 'description', 'category']) {
    if (fields[key] !== undefined && fields[key] !== ticket[key]) {
      ticket[key] = fields[key];
      ticket.log('edited', req.user._id, null, key);
    }
  }
  if (isAdmin) {
    if (fields.status !== undefined && fields.status !== ticket.status) {
      ticket.log('status', req.user._id, ticket.status, fields.status);
      ticket.status = fields.status;
    }
    if (fields.priority !== undefined && fields.priority !== ticket.priority) {
      ticket.log('priority', req.user._id, ticket.priority, fields.priority);
      ticket.priority = fields.priority;
    }
    if (fields.assignedTo !== undefined) {
      ticket.log('assigned', req.user._id, ticket.assignedTo, fields.assignedTo);
      ticket.assignedTo = fields.assignedTo;
    }
  }

  await ticket.save();
  await ticket.populate([
    { path: 'createdBy', select: 'username email role' },
    { path: 'assignedTo', select: 'username email role' },
  ]);
  res.json({ success: true, message: 'Ticket updated', data: { ticket } });
});

// DELETE /api/tickets/:id
exports.deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await loadAuthorizedTicket(req.params.id, req.user);
  await Comment.deleteMany({ ticket: ticket._id });
  await ticket.deleteOne();
  res.json({ success: true, message: 'Ticket deleted' });
});

exports.loadAuthorizedTicket = loadAuthorizedTicket;
