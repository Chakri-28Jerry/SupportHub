const express = require('express');
const ctrl = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect, authorize('admin'));

router.get('/dashboard', ctrl.getDashboard);
router.get('/tickets', ctrl.getAllTickets);
router.get('/users', ctrl.getAllUsers);
router.patch('/tickets/:id/status', ctrl.updateStatus);
router.patch('/tickets/:id/priority', ctrl.updatePriority);
router.patch('/tickets/:id/assign', ctrl.assignTicket);

module.exports = router;
