const Comment = require('../models/Comment');
const asyncHandler = require('../utils/asyncHandler');
const { validateComment } = require('../utils/validators');
const { loadAuthorizedTicket } = require('./ticketController');

// POST /api/comments/:ticketId  (ticket owner or any admin)
exports.addComment = asyncHandler(async (req, res) => {
  const ticket = await loadAuthorizedTicket(req.params.ticketId, req.user);
  const { text } = validateComment(req.body);
  const comment = await Comment.create({ ticket: ticket._id, user: req.user._id, text });
  await comment.populate('user', 'username role');
  res.status(201).json({ success: true, message: 'Comment added', data: { comment } });
});

// GET /api/comments/:ticketId
exports.getComments = asyncHandler(async (req, res) => {
  const ticket = await loadAuthorizedTicket(req.params.ticketId, req.user);
  const comments = await Comment.find({ ticket: ticket._id }).sort({ createdAt: 1 }).populate('user', 'username role');
  res.json({ success: true, data: { comments } });
});
