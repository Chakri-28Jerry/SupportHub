const express = require('express');
const ctrl = require('../controllers/ticketController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/').post(ctrl.createTicket).get(ctrl.getTickets);
router.get('/stats', ctrl.getMyStats); // must be before /:id
router.route('/:id').get(ctrl.getTicket).put(ctrl.updateTicket).delete(ctrl.deleteTicket);

module.exports = router;
