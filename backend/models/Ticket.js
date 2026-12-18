const mongoose = require('mongoose');
const Counter = require('./Counter');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../utils/constants');

const historySchema = new mongoose.Schema(
  {
    action: { type: String, required: true }, // created | status | priority | assigned | edited
    from: { type: String },
    to: { type: String },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, unique: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Pending' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    history: [historySchema],
  },
  { timestamps: true }
);

ticketSchema.index({ status: 1, priority: 1 });

// Atomic counter => unique IDs even under concurrent creates.
ticketSchema.pre('validate', async function assignTicketId(next) {
  if (this.isNew && !this.ticketId) {
    const seq = await Counter.next('ticket');
    this.ticketId = `TKT-${String(seq).padStart(6, '0')}`;
  }
  next();
});

ticketSchema.methods.log = function log(action, by, from, to) {
  this.history.push({ action, by, from: from == null ? undefined : String(from), to: to == null ? undefined : String(to) });
};

ticketSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Ticket', ticketSchema);
