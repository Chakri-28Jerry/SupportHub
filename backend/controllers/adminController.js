const Ticket = require('../models/Ticket');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId, isValidObjectId, validateEnum } = require('../utils/validators');
const { parsePagination, pageMeta, buildTicketFilter, escapeRegex } = require('../utils/query');
const { STATUSES, PRIORITIES, ROLES } = require('../utils/constants');

const populate = (q) =>
  q.populate('createdBy', 'username email role').populate('assignedTo', 'username email role');

const findTicket = async (id) => {
  assertObjectId(id, 'ticket id');
  const ticket = await Ticket.findById(id);
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  return ticket;
};

const respond = async (res, ticket, message) => {
  await ticket.populate([
    { path: 'createdBy', select: 'username email role' },
    { path: 'assignedTo', select: 'username email role' },
  ]);
  res.json({ success: true, message, data: { ticket } });
};

// GET /api/admin/dashboard
exports.getDashboard = asyncHandler(async (_req, res) => {
  const [total, pending, inProgress, resolved, highPriority, users, recent] = await Promise.all([
    Ticket.countDocuments(),
    Ticket.countDocuments({ status: 'Pending' }),
    Ticket.countDocuments({ status: 'In Progress' }),
    Ticket.countDocuments({ status: 'Resolved' }),
    Ticket.countDocuments({ priority: 'High', status: { $ne: 'Resolved' } }),
    User.countDocuments(),
    populate(Ticket.find().sort({ createdAt: -1 }).limit(5)),
  ]);
  res.json({
    success: true,
    data: { stats: { total, pending, inProgress, resolved, highPriority, users }, recentTickets: recent },
  });
});

// GET /api/admin/tickets
exports.getAllTickets = asyncHandler(async (req, res) => {
  const filter = buildTicketFilter(req.query);
  const pg = parsePagination(req.query);
  const [tickets, total] = await Promise.all([
    populate(Ticket.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit)),
    Ticket.countDocuments(filter),
  ]);
  res.json({ success: true, data: { tickets, pagination: pageMeta(pg, total) } });
});

// GET /api/admin/users
exports.getAllUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = validateEnum(req.query.role, ROLES, 'Role');
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const rx = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i');
    filter.$or = [{ username: rx }, { email: rx }];
  }
  const pg = parsePagination(req.query);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);

  const counts = await Ticket.aggregate([
    { $match: { createdBy: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$createdBy', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const data = users.map((u) => ({ ...u.toJSON(), ticketCount: countMap.get(String(u._id)) || 0 }));

  res.json({ success: true, data: { users: data, pagination: pageMeta(pg, total) } });
});

// PATCH /api/admin/tickets/:id/status
exports.updateStatus = asyncHandler(async (req, res) => {
  const status = validateEnum(req.body.status, STATUSES, 'Status');
  const ticket = await findTicket(req.params.id);
  if (ticket.status !== status) {
    ticket.log('status', req.user._id, ticket.status, status);
    ticket.status = status;
    await ticket.save();
  }
  await respond(res, ticket, 'Status updated');
});

// PATCH /api/admin/tickets/:id/priority
exports.updatePriority = asyncHandler(async (req, res) => {
  const priority = validateEnum(req.body.priority, PRIORITIES, 'Priority');
  const ticket = await findTicket(req.params.id);
  if (ticket.priority !== priority) {
    ticket.log('priority', req.user._id, ticket.priority, priority);
    ticket.priority = priority;
    await ticket.save();
  }
  await respond(res, ticket, 'Priority updated');
});

// PATCH /api/admin/tickets/:id/assign   body: { assignedTo: <adminId> | null }
exports.assignTicket = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;
  if (assignedTo === undefined) throw new ApiError(400, 'assignedTo is required (user id or null)');
  if (assignedTo !== null) {
    if (!isValidObjectId(assignedTo)) throw new ApiError(400, 'Invalid assignedTo id');
    const assignee = await User.findById(assignedTo);
    if (!assignee) throw new ApiError(404, 'Assignee not found');
    if (assignee.role !== 'admin') throw new ApiError(400, 'Tickets can only be assigned to administrators');
  }
  const ticket = await findTicket(req.params.id);
  ticket.log('assigned', req.user._id, ticket.assignedTo, assignedTo);
  ticket.assignedTo = assignedTo;
  await ticket.save();
  await respond(res, ticket, assignedTo ? 'Ticket assigned' : 'Ticket unassigned');
});
