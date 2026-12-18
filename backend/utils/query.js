const { CATEGORIES, PRIORITIES, STATUSES } = require('./constants');
const { isValidObjectId } = require('./validators');
const ApiError = require('./ApiError');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

const pageMeta = ({ page, limit }, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(Math.ceil(total / limit), 1),
});

/**
 * Builds a Mongo filter for ticket listing from query string params.
 * Values are checked against allowed enums; the search term is regex-escaped.
 */
const buildTicketFilter = (query, base = {}) => {
  const filter = { ...base };
  if (query.status) {
    if (!STATUSES.includes(query.status)) throw new ApiError(400, `Invalid status filter`);
    filter.status = query.status;
  }
  if (query.priority) {
    if (!PRIORITIES.includes(query.priority)) throw new ApiError(400, `Invalid priority filter`);
    filter.priority = query.priority;
  }
  if (query.category) {
    if (!CATEGORIES.includes(query.category)) throw new ApiError(400, `Invalid category filter`);
    filter.category = query.category;
  }
  if (query.assignedTo) {
    if (query.assignedTo === 'unassigned') filter.assignedTo = null;
    else if (isValidObjectId(query.assignedTo)) filter.assignedTo = query.assignedTo;
    else throw new ApiError(400, 'Invalid assignedTo filter');
  }
  if (typeof query.search === 'string' && query.search.trim()) {
    const rx = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { ticketId: rx }];
  }
  return filter;
};

module.exports = { parsePagination, pageMeta, buildTicketFilter, escapeRegex };
